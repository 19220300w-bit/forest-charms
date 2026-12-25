if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  const worker=navigator.serviceWorker;
  function cacheCurrent() {
    for(const id of [place.id,preparedId].filter(Boolean)){
      worker.controller?.postMessage({scene:new URL('./'+id+'.webp',document.baseURI).href});
    }
  }
  worker.addEventListener('controllerchange',cacheCurrent);
  window.addEventListener('online',()=>{
    cacheCurrent();
    // Re-request the full scene after the offline preview.
    for(const node of [document.body,arrival]){
      if(node.dataset.biome && (node===document.body||arrival.open))
        node.style.setProperty('--scene','url("./'+node.dataset.biome+'.webp?full")');
    }
  });
  window.addEventListener('load', () => {
    worker.register('./sw.js').catch(error=>{
      console.warn('Не удалось сохранить игру для запуска без сети.', error);
    });
  });
}
