// MathJax (2 MB) is loaded only for notes that contain math, and never blocks the text.
const SRC = new URL('../../vendor/tex-svg.js', import.meta.url).href;
let loading = null;

export function loadMath() {
  if (loading) return loading;
  window.MathJax = {
    tex: { inlineMath: [['\\(', '\\)']], displayMath: [['\\[', '\\]']], processEscapes: true },
    options: { ignoreHtmlClass: '.*', processHtmlClass: 'arithmatex' },
    svg: { fontCache: 'local' },
    startup: { typeset: false },
  };
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SRC;
    script.async = true;
    script.onload = () => window.MathJax.startup.promise.then(resolve, reject);
    script.onerror = () => { loading = null; script.remove(); reject(new Error('MathJax failed to load')); };
    document.head.append(script);
  });
  return loading;
}

export async function typeset(element) {
  await loadMath();
  await window.MathJax.typesetPromise([element]);
}
export function clearMath(element) { window.MathJax?.typesetClear?.([element]); }
