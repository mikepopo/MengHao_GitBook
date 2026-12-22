/* eslint-disable react/no-unknown-property */
import CONFIG from './config'
import { themeConsoleStyle } from '@/lib/themeConsoleStyle'
/**
 * 此处样式只对当前主题生效
 * 此处不支持tailwindCSS的 @apply 语法
 * @returns
 */
const Style = () => {
  return (
    <style jsx global>{`
      // 底色
      .dark body {
        background-color: black;
      }

      /* Keep heading anchors below the fixed 64px GitBook header. */
      #theme-gitbook .notion-header-anchor {
        top: -88px;
      }

      /* Article reading rhythm, scoped to GitBook; keep the rest of the site unchanged. */
      #theme-gitbook #notion-article {
        font-size: 16px;
        line-height: 1.8;
      }
      #theme-gitbook #notion-article .notion-text {
        line-height: 1.8;
        padding: 4px 2px !important;
        margin: 4px 0 !important;
      }
      #theme-gitbook #notion-article .notion-h {
        line-height: 1.35;
        margin-bottom: 0.5em;
      }
      #theme-gitbook #notion-article .notion-h1 { margin-top: 1.7em; }
      #theme-gitbook #notion-article .notion-h2 { margin-top: 1.5em; }
      #theme-gitbook #notion-article .notion-h3,
      #theme-gitbook #notion-article .notion-h4 { margin-top: 1.35em; }
      #theme-gitbook #notion-article .notion-toggle:has(> summary > .notion-h) {
        margin: 1.3em 0;
        padding: 2px;
      }
      #theme-gitbook #notion-article .notion-toggle > summary > .notion-h {
        margin: 0;
      }
      #theme-gitbook #notion-article .notion-toggle > div {
        padding-top: 0.4em;
      }
      #theme-gitbook #notion-article .notion-list li { line-height: 1.8; padding-block: 3px; }
      #theme-gitbook #notion-article .notion-asset-wrapper { margin-block: 1.5rem; }
      #theme-gitbook #notion-article .notion-quote,
      #theme-gitbook #notion-article .notion-callout,
      #theme-gitbook #notion-article .notion-code { margin-block: 1.25rem; }
      /* Compact text inside callouts stays grouped as one block. */
      #theme-gitbook #notion-article .notion-callout-text .notion-text {
        margin: 0 !important;
        padding: 0 !important;
      }
      @media (max-width: 767px) {
        #theme-gitbook #container-inner:has(#notion-article) { padding-inline: 20px; }
        #theme-gitbook #notion-article .notion-toggle:has(> summary > .notion-h) {
          margin-block: 1em;
        }
      }

      .bottom-button-group {
        box-shadow: 0px -3px 10px 0px rgba(0, 0, 0, 0.1);
      }

      ${themeConsoleStyle('gitbook', CONFIG)}
  `}</style>
  )
}

export { Style }
