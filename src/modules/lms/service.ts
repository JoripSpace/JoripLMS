import { randomHex } from '../../security.ts';
import { periodInput } from './access.ts';

export async function grantEnrollment(
  db:D1Database,
  userId:string,
  courseId:string,
  sourceType:'free'|'admin'|'order',
  sourceId:string|null,
  actorId:string|null,
  sourceEventId:string|null,
) {
  const existing=await db.prepare(`SELECT id,status FROM enrollments WHERE user_id=? AND course_id=?`).bind(userId,courseId).first<{id:string;status:string}>();
  const now=Date.now();
  const id=existing?.id??randomHex(16);
  if(existing?.status==='active'||existing?.status==='completed') return {id,created:false};
  const course=await db.prepare('SELECT duration_days FROM courses WHERE id=?').bind(courseId).first<{duration_days:number|null}>();
  const expires=course?.duration_days ? now+course.duration_days*86400000 : null;
  try {
    await db.batch([
      existing
        ? db.prepare(`UPDATE enrollments SET status='active',completed_at=NULL,source_type=?,source_id=?,updated_at=?,starts_at=?,expires_at=? WHERE id=?`).bind(sourceType,sourceId,now,now,expires,id)
        : db.prepare(`INSERT INTO enrollments(id,user_id,course_id,status,enrolled_at,source_type,source_id,updated_at,starts_at,expires_at) VALUES(?,?,?,'active',?,?,?,?,?,?)`).bind(id,userId,courseId,now,sourceType,sourceId,now,now,expires),
      db.prepare(`INSERT INTO enrollment_history(id,enrollment_id,previous_status,next_status,source_type,source_id,source_event_id,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?,?)`).bind(randomHex(16),id,existing?.status??null,'active',sourceType,sourceId,sourceEventId,actorId,now),
    ]);
    return {id,created:true};
  } catch(error) {
    if(error instanceof Error&&/unique/i.test(error.message)) return {id,created:false};
    throw error;
  }
}

export async function setEnrollmentStatus(db:D1Database,enrollmentId:string,status:'active'|'cancelled',actorId:string,reason:string) {
  const row=await db.prepare(`SELECT status FROM enrollments WHERE id=?`).bind(enrollmentId).first<{status:string}>();
  if(!row)return {status:404,body:{error:'not_found'}};
  if(row.status===status)return {status:200,body:{ok:true,unchanged:true}};
  if(reason.trim().length<2||reason.length>500)return {status:400,body:{error:'invalid_reason'}};
  const now=Date.now();
  await db.batch([
    db.prepare(`UPDATE enrollments SET status=?,completed_at=CASE WHEN ?='active' THEN NULL ELSE completed_at END,updated_at=? WHERE id=?`).bind(status,status,now,enrollmentId),
    db.prepare(`INSERT INTO enrollment_history(id,enrollment_id,previous_status,next_status,source_type,actor_id,reason,created_at) VALUES(?,?,?,?, 'admin',?,?,?)`).bind(randomHex(16),enrollmentId,row.status,status,actorId,reason.trim(),now),
  ]);
  return {status:200,body:{ok:true}};
}

export async function updateLessonProgress(db:D1Database,userId:string,courseId:string,lessonId:string,completed:boolean,lastPosition:number|null) {
  const now=Date.now();
  const row=await db.prepare(`SELECT e.id enrollment_id,e.status,l.id lesson_id,l.duration_seconds FROM enrollments e JOIN lessons l ON l.course_id=e.course_id JOIN courses c ON c.id=l.course_id WHERE e.user_id=? AND e.course_id=? AND e.status IN ('active','completed') AND (e.starts_at IS NULL OR e.starts_at<=?) AND (e.expires_at IS NULL OR e.expires_at>?) AND c.status='published' AND l.id=? AND l.status='published' AND l.archived=0`).bind(userId,courseId,now,now,lessonId).first<{enrollment_id:string;lesson_id:string;status:string;duration_seconds:number}>();
  if(!row)return {status:403,body:{error:'lesson_access_denied'}};
  if(lastPosition!==null&&(!Number.isInteger(lastPosition)||lastPosition<0||lastPosition>(row.duration_seconds||86400)))return {status:400,body:{error:'invalid_position'}};
  await db.prepare(`INSERT INTO lesson_progress(enrollment_id,lesson_id,completed_at,started_at,updated_at,last_position) VALUES(?,?,?, ?,?,?) ON CONFLICT(enrollment_id,lesson_id) DO UPDATE SET completed_at=COALESCE(lesson_progress.completed_at,excluded.completed_at),started_at=COALESCE(lesson_progress.started_at,excluded.started_at),updated_at=excluded.updated_at,last_position=COALESCE(excluded.last_position,lesson_progress.last_position)`).bind(row.enrollment_id,lessonId,completed?now:null,now,now,lastPosition).run();
  const completion=await refreshEnrollmentCompletion(db,row.enrollment_id,lessonId);
  return {status:200,body:{ok:true,...completion}};
}

export async function refreshEnrollmentCompletion(db:D1Database,enrollmentId:string,sourceId:string){
  const enrollment=await db.prepare('SELECT id,course_id,status FROM enrollments WHERE id=?').bind(enrollmentId).first<{id:string;course_id:string;status:string}>();
  if(!enrollment)return {completed:false,progress:0};
  const [lessons,assessments]=await Promise.all([
    db.prepare(`SELECT COUNT(*) required_count,SUM(CASE WHEN lp.completed_at IS NOT NULL THEN 1 ELSE 0 END) completed_count FROM lessons l LEFT JOIN lesson_progress lp ON lp.lesson_id=l.id AND lp.enrollment_id=? WHERE l.course_id=? AND l.status='published' AND l.archived=0 AND l.is_required=1`).bind(enrollmentId,enrollment.course_id).first<{required_count:number;completed_count:number|null}>(),
    db.prepare(`SELECT COUNT(*) required_count,SUM(CASE WHEN EXISTS(SELECT 1 FROM lesson_assessment_attempts a WHERE a.assessment_id=la.id AND a.enrollment_id=? AND a.passed=1) THEN 1 ELSE 0 END) passed_count FROM lesson_assessments la JOIN lessons l ON l.id=la.lesson_id WHERE l.course_id=? AND l.status='published' AND l.archived=0 AND la.status='published' AND la.required_to_pass=1`).bind(enrollmentId,enrollment.course_id).first<{required_count:number;passed_count:number|null}>(),
  ]);
  const requiredLessons=Number(lessons?.required_count||0),completedLessons=Number(lessons?.completed_count||0);
  const requiredAssessments=Number(assessments?.required_count||0),passedAssessments=Number(assessments?.passed_count||0);
  const required=requiredLessons+requiredAssessments,done=completedLessons+passedAssessments;
  const complete=required>0&&done===required;
  if(complete&&enrollment.status==='active'){
    const now=Date.now();
    await db.batch([
      db.prepare(`INSERT INTO enrollment_history(id,enrollment_id,previous_status,next_status,source_type,source_id,created_at) SELECT ?,id,'active','completed','progress',?,? FROM enrollments WHERE id=? AND status='active'`).bind(randomHex(16),sourceId,now,enrollmentId),
      db.prepare(`UPDATE enrollments SET status='completed',completed_at=?,updated_at=? WHERE id=? AND status='active'`).bind(now,now,enrollmentId),
    ]);
  }
  return {completed:complete,progress:required?Math.round(done/required*100):0,requiredCount:required,completedCount:done};
}

export async function setEnrollmentPeriod(db:D1Database,id:string,starts:unknown,expires:unknown,actorId:string,reason:string) {
  const period=periodInput(starts,expires);
  if(!period||reason.trim().length<2||reason.length>500)return {status:400,body:{error:'invalid_period'}};
  const row=await db.prepare('SELECT id FROM enrollments WHERE id=?').bind(id).first();
  if(!row)return {status:404,body:{error:'not_found'}};
  const now=Date.now();
  await db.batch([
    db.prepare('UPDATE enrollments SET starts_at=?,expires_at=?,updated_at=? WHERE id=?').bind(period.startsAt,period.expiresAt,now,id),
    db.prepare('INSERT INTO enrollment_period_history(id,enrollment_id,starts_at,expires_at,actor_id,reason,created_at) VALUES(?,?,?,?,?,?,?)').bind(randomHex(16),id,period.startsAt,period.expiresAt,actorId,reason.trim(),now),
  ]);
  return {status:200,body:{ok:true}};
}

export async function grantCourseEnrollmentsForOrder(db:D1Database,orderId:string,eventId:string) {
  const rows=await db.prepare(`SELECT DISTINCT o.user_id,cp.course_id,i.id order_item_id FROM orders o JOIN order_items i ON i.order_id=o.id JOIN course_products cp ON cp.product_id=i.product_id WHERE o.id=? AND o.user_id IS NOT NULL`).bind(orderId).all<{user_id:string;course_id:string;order_item_id:string}>();
  for(const row of rows.results)await grantEnrollment(db,row.user_id,row.course_id,'order',row.order_item_id,null,`${eventId}:${row.course_id}`);
}
