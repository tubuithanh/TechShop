function a(t){return`"${(t==null?"":String(t)).replace(/"/g,'""')}"`}function d(t,n,o){const l=[n,...o].map(r=>r.map(a).join(",")).join(`\r
`),s=new Blob(["\uFEFF"+l],{type:"text/csv;charset=utf-8"}),c=URL.createObjectURL(s),e=document.createElement("a");e.href=c,e.download=t,e.click(),URL.revokeObjectURL(c)}export{d};
