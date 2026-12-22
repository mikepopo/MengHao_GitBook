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

      /* Navigation stays visible; wrapping adds rows rather than hiding items. */
      #theme-gitbook .gitbook-header-inner {
        display: grid;
        grid-template-areas: 'logo nav actions';
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        gap: 0 clamp(8px, 1vw, 16px);
        padding: 0 20px;
        min-height: 64px;
      }
      #theme-gitbook .gitbook-header-logo { grid-area: logo; min-width: 0; }
      #theme-gitbook .gitbook-header-nav { grid-area: nav; min-width: 0; }
      #theme-gitbook .gitbook-header-actions { grid-area: actions; display: flex; align-items: center; gap: 16px; }
      #theme-gitbook .gitbook-header-menu { display: flex; flex-wrap: wrap; align-items: center; margin: 0; padding: 0; gap: 0 clamp(2px, .5vw, 10px); }
      #theme-gitbook .gitbook-nav-item { position: relative; }
      #theme-gitbook .gitbook-nav-control {
        display: flex; align-items: center; white-space: nowrap; min-height: 44px;
        padding: 0 clamp(4px, .6vw, 10px); font-size: clamp(14px, .95vw, 16px);
      }
      #theme-gitbook .gitbook-nav-control:focus-visible { outline: 2px solid #2783de; outline-offset: -2px; border-radius: 4px; }
      #theme-gitbook .gitbook-nav-submenu {
        position: absolute; top: 100%; z-index: 30; width: max-content;
        max-width: min(320px, calc(100vw - 16px)); border-radius: 6px;
      }
      #theme-gitbook .gitbook-nav-submenu[hidden] { display: none; }
      #theme-gitbook .gitbook-nav-submenu-link { display: block; padding: 12px 16px; white-space: normal; font-size: 14px; }
      #theme-gitbook .gitbook-header-search { width: clamp(120px, 14vw, 208px); }
      #theme-gitbook #center-wrapper,
      #theme-gitbook .gitbook-side-sticky { padding-top: var(--gitbook-header-height, 64px); }
      #theme-gitbook .notion-header-anchor { top: calc(-1 * (var(--gitbook-header-height, 64px) + 24px)); }
      @media (max-width: 1500px) {
        #theme-gitbook .gitbook-header-inner {
          grid-template-areas: 'logo actions' 'nav nav';
          grid-template-columns: minmax(0, 1fr) auto;
          padding-block: 6px;
        }
      }
      @media (max-width: 1200px) {
        #theme-gitbook .gitbook-search-shortcut { display: none; }
      }
      @media (max-width: 767px) {
        #theme-gitbook .gitbook-header-inner { padding-inline: 12px; }
        #theme-gitbook .gitbook-header-logo a { font-size: 16px; }
        #theme-gitbook .gitbook-header-actions { gap: 8px; }
        #theme-gitbook .gitbook-header-search { width: 108px; }
        #theme-gitbook .gitbook-header-search input { padding-left: 32px; font-size: 14px; }
        #theme-gitbook .gitbook-header-search > div:first-child { margin-left: 10px; }
        #theme-gitbook .gitbook-search-shortcut { display: none; }
      }

      @media (max-width: 360px) {
        #theme-gitbook .gitbook-header-logo a { font-size: 14px; }
        #theme-gitbook .gitbook-header-search { width: 90px; }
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
