export const APPLICATION_ADMIN_JS = `
all('[data-definition-form]').forEach(form=>form.addEventListener('submit',async event=>{
  event.preventDefault();const data=Object.fromEntries(new FormData(form));
  data.fields=all('[data-definition-field]',form).filter(row=>one('[name=field_key]',row).value.trim()||one('[name=field_label]',row).value.trim()).map(row=>({key:one('[name=field_key]',row).value.trim(),label:one('[name=field_label]',row).value.trim(),type:one('[name=field_type]',row).value,required:one('[name=field_required]',row).checked,options:one('[name=field_options]',row).value.split(',').map(x=>x.trim()).filter(Boolean)}));
  data.version=Number(form.dataset.version);data.enabled=data.enabled==='1';
  for(const key of ['opens_at','closes_at','event_at'])data[key]=data[key]?new Date(data[key]).toISOString():null;
  try{const result=await request('/api/admin/forms'+(form.dataset.id?'/'+form.dataset.id:''),{method:form.dataset.id?'PATCH':'POST',body:JSON.stringify(data)});form.dataset.version=String(result.version);if(!form.dataset.id)location.href='/admin/forms/'+result.id+'/edit';else notify('신청 양식을 저장했습니다.');}catch(error){message(form,error.message,'error')}
}));
all('[data-submission-form]').forEach(form=>form.addEventListener('submit',async event=>{
  event.preventDefault();try{await request('/api/admin/forms/submissions/'+form.dataset.id,{method:'PATCH',body:JSON.stringify(Object.fromEntries(new FormData(form)))});notify('신청 처리를 저장했습니다.');}catch(error){message(form,error.message,'error')}
}));
`;
