export type PdfStudioAnchor={id:string;file:string;pages:number[]};
export function pdfStudioChapter(anchors:PdfStudioAnchor[],filename:string,page:number):string|null{
 const base=(name:string)=>name.replace(/\\/g,'/').split('/').pop();
 const candidates=anchors.filter(a=>base(a.file)===base(filename)&&a.pages.some(p=>Number.isInteger(p)&&p>0)).map(a=>({...a,start:Math.min(...a.pages)})).sort((a,b)=>a.start-b.start);
 const exact=candidates.filter(a=>a.pages.includes(page));if(exact.length===1)return exact[0].id;if(exact.length>1)return null;
 const previous=candidates.filter(a=>a.start<page).at(-1),next=candidates.find(a=>a.start>page);
 return previous&&next&&candidates.filter(a=>a.start===previous.start).length===1?previous.id:null;
}
