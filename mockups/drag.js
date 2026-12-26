(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.CardDrag=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  // Prefer the closest card center among rectangles within the snap margin.
  function nearestTarget(x,y,targets,margin=18) {
    let best=null, distance=Infinity;
    for(const target of targets) {
      const r=target.rect;
      if(x<r.left-margin || x>r.right+margin || y<r.top-margin || y>r.bottom+margin) continue;
      const d=(x-(r.left+r.right)/2)**2+(y-(r.top+r.bottom)/2)**2;
      if(d<distance) {best=target;distance=d;}
    }
    return best;
  }
  return {nearestTarget};
});
