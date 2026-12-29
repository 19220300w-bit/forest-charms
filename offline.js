if(location.protocol!=='file:' && 'serviceWorker' in navigator){
  const worker=navigator.serviceWorker;
  let refresh=0;
  function refreshArt(){
    if(!worker.controller)return;
    // Use a fresh CSS URL so the browser replaces an in-memory offline preview.
    const suffix='?full='+ ++refresh;
    const image=file=>'url("./'+file+'.webp'+suffix+'")';
    const root=document.documentElement.style;
    root.setProperty('--shells',image('shells'));
    document.body.style.setProperty('--portraits',image('cats-icons'));
    for(const node of [document.body,arrival]){
      if(!node.dataset.biome || (node===arrival&&!arrival.open))continue;
      const canvas=node===document.body?root:node.style;
      canvas.setProperty('--scene',image(node.dataset.biome));
      node.style.setProperty('--tokens',image(node.dataset.biome+'-icons'));
    }
    if(preparedId){
      for(const file of [preparedId,preparedId+'-icons'])
        worker.controller.postMessage({scene:new URL('./'+file+'.webp',document.baseURI).href});
    }
  }
  worker.addEventListener('controllerchange',refreshArt);
  window.addEventListener('online',refreshArt);
  window.addEventListener('load',()=>{
    worker.register('./sw.js').catch(error=>{
      console.warn('Не удалось сохранить игру для запуска без сети.', error);
    });
  });
}
