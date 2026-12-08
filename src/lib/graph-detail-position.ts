type Rect={left:number;top:number;width:number;height:number};
export function graphDetailPosition(node:Rect,view:Rect,naturalHeight=300){
 const gap=12,left=view.left+gap,top=view.top+gap,right=view.left+view.width-gap,bottom=view.top+view.height-gap;
 const width=Math.min(340,Math.max(0,right-left)),height=Math.min(400,naturalHeight,Math.max(0,bottom-top));
 const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b));
 const r=node.left+node.width,b=node.top+node.height;
 if(r+gap+width<=right)return {left:r+gap,top:clamp(node.top,top,bottom-height),width,maxHeight:Math.min(400,bottom-top),placement:'right'};
 if(node.left-gap-width>=left)return {left:node.left-gap-width,top:clamp(node.top,top,bottom-height),width,maxHeight:Math.min(400,bottom-top),placement:'left'};
 const below=Math.max(0,bottom-b-gap),above=Math.max(0,node.top-gap-top),placeBelow=below>=height||below>=above;
 const available=placeBelow?below:above,maxHeight=Math.min(400,Math.max(Math.min(200,bottom-top),available)),actualHeight=Math.min(height,maxHeight);
 return {left:clamp(node.left+node.width/2-width/2,left,right-width),top:clamp(placeBelow?b+gap:node.top-gap-actualHeight,top,bottom-actualHeight),width,maxHeight,placement:placeBelow?'below':'above'};
}
