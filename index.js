// 主入口：聚合导出各子模块，便于按需或整体引用

export { FILTER_CONFIG, filterInput as filterInput, filterRichText, filterStrict, getFilterStats, hasDangerousContent, hasRichText, default as InputFilter } from './inputFilter.js'

export { default as inputFilterDirectives, customFilter as vCustomFilter, inputFilter as vInputFilter, richTextFilter as vRichTextFilter, safeInput as vSafeInput, strictFilter as vStrictFilter } from './inputFilterDirective.js'

export { formInputFilterMixin, inputFilterMixin, default as inputFilterMixins, tableInputFilterMixin } from './inputFilterMixin.js'

export { addFieldFilterConfig, clearDangerInputStats, filterInputObject, filterInputValue, getDangerInputStats, getInputFilterMode, default as inputFilterInterceptor, isInputSafe, removeFieldFilterConfig, updateGlobalFilterConfig } from './inputFilterInterceptor.js'

export { addHttpExcludeUrl, clearHttpFilterStats, createAxiosInterceptors, createVueResourceInterceptors, filterHttpRequestData, getHttpFilterStats, default as httpFilterInterceptor, removeHttpExcludeUrl, updateHttpFilterConfig } from './inputFilterHttpInterceptor.js'

export { destroyInputFilter, getInputFilterStatus, default as globalInitializer, initGlobalInputFilter, updateInputFilterInitConfig } from './inputFilterInit.js'

// 默认导出核心过滤类
export { default } from './inputFilter.js'

