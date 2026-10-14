// Yalnızca page-agent PageController'ın ham çıktısını sayfaya açar (karşılaştırma deneyi için).
import { PageController } from '@page-agent/page-controller';
window.__pageAgentText = async () => {
  const pc = new PageController({ viewportExpansion: -1 });
  const s = await pc.updateTree();
  await pc.cleanUpHighlights();
  return s;
};
