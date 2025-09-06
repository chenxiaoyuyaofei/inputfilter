/**
 * 全局输入过滤拦截器
 * 用于自动拦截和过滤所有用户输入，防止富文本输入攻击和XSS攻击
 */

import { filterInput, filterRichText, filterStrict, hasDangerousContent } from './inputFilter'

/**
 * 全局输入过滤配置
 */
const GLOBAL_FILTER_CONFIG = {
  // 默认过滤模式
  defaultMode: 'basic', // 'basic', 'rich', 'strict'

  // 字段过滤配置
  fieldConfig: {
    // 严格过滤的字段（只允许纯文本）
    strict: [
      'username', 'name', 'title', 'code', 'number', 'id', 'phone', 'mobile',
      'email', 'address', 'remark', 'note', 'description', 'memo'
    ],

    // 富文本过滤的字段（允许基本HTML标签）
    rich: [
      'content', 'body', 'text', 'message', 'comment', 'reply', 'detail',
      'summary', 'introduction', 'instruction', 'help'
    ],

    // 基础过滤的字段（移除HTML标签和危险内容）
    basic: [
      'search', 'keyword', 'query', 'filter', 'sort', 'order', 'status',
      'type', 'category', 'tag', 'label', 'value', 'data'
    ]
  },

  // 危险内容检测配置
  dangerDetection: {
    enabled: true,
    showWarning: true,
    logAttempts: true
  },

  // 过滤选项
  filterOptions: {
    basic: {
      maxLength: 1000,
      removeHtmlTags: true,
      removeDangerousPatterns: true,
      removeHtmlEntities: true
    },
    rich: {
      maxLength: 5000,
      allowedTags: ['p', 'br', 'b', 'i', 'u', 'strong', 'em', 'span'],
      removeAttributes: true
    },
    strict: {
      maxLength: 500,
      removeSpecialChars: false,
      allowedChars: /[\u4e00-\u9fa5a-zA-Z0-9\s\-_.,!?@#$%^&*()+=[\]{}|\\:";'<>/]/
    }
  }
}

/**
 * 全局输入过滤拦截器类
 */
class InputFilterInterceptor {
  constructor(config = {}) {
    this.config = { ...GLOBAL_FILTER_CONFIG, ...config }
    this.dangerAttempts = new Map() // 记录危险输入尝试
    this.init()
  }

  /**
   * 初始化拦截器
   */
  init() {
    // 拦截原生输入事件
    this.interceptNativeInput()

    // 拦截Vue组件输入
    this.interceptVueInput()

    // 拦截表单提交
    this.interceptFormSubmit()

    // 拦截HTTP请求
    this.interceptHttpRequest()
  }

  /**
   * 拦截原生输入事件
   */
  interceptNativeInput() {
    if (typeof document === 'undefined') return

    // 拦截所有输入框的输入事件
    document.addEventListener('input', (event) => {
      if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
        this.handleInput(event)
      }
    }, true)

    // 拦截粘贴事件
    document.addEventListener('paste', (event) => {
      if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
        this.handlePaste(event)
      }
    }, true)
  }

  /**
   * 拦截Vue组件输入
   */
  interceptVueInput() {
    // 这里会在Vue混入中实现
  }

  /**
   * 拦截表单提交
   */
  interceptFormSubmit() {
    if (typeof document === 'undefined') return

    document.addEventListener('submit', (event) => {
      this.handleFormSubmit(event)
    }, true)
  }

  /**
   * 拦截HTTP请求
   */
  interceptHttpRequest() {
    // 这里会在HTTP拦截器中实现
  }

  /**
   * 处理输入事件
   */
  handleInput(event) {
    const target = event.target
    const value = target.value

    if (!value) return

    // 检测危险内容
    if (this.config.dangerDetection.enabled && hasDangerousContent(value)) {
      this.handleDangerousInput(target, value, 'input')
      return
    }

    // 获取字段过滤模式
    const filterMode = this.getFieldFilterMode(target)

    // 过滤输入
    const filteredValue = this.filterValue(value, filterMode)

    // 如果值发生变化，更新输入框
    if (filteredValue !== value) {
      target.value = filteredValue
      // 触发input事件，确保Vue等框架能检测到变化
      target.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }

  /**
   * 处理粘贴事件
   */
  handlePaste(event) {
    const target = event.target
    const clipboardData = event.clipboardData || window.clipboardData
    const pastedText = clipboardData.getData('text')

    if (!pastedText) return

    // 检测危险内容
    if (this.config.dangerDetection.enabled && hasDangerousContent(pastedText)) {
      event.preventDefault()
      this.handleDangerousInput(target, pastedText, 'paste')
      return
    }

    // 获取字段过滤模式
    const filterMode = this.getFieldFilterMode(target)

    // 过滤粘贴内容
    const filteredText = this.filterValue(pastedText, filterMode)

    // 如果内容发生变化，阻止默认粘贴并使用过滤后的内容
    if (filteredText !== pastedText) {
      event.preventDefault()
      const start = target.selectionStart
      const end = target.selectionEnd
      const currentValue = target.value
      target.value = currentValue.substring(0, start) + filteredText + currentValue.substring(end)
      target.selectionStart = target.selectionEnd = start + filteredText.length
      target.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }

  /**
   * 处理表单提交
   */
  handleFormSubmit(event) {
    const form = event.target
    const formData = new FormData(form)
    const filteredData = {}

    // 过滤所有表单字段
    for (const [key, value] of formData.entries()) {
      if (typeof value === 'string') {
        const filterMode = this.getFieldFilterMode({ name: key })
        filteredData[key] = this.filterValue(value, filterMode)
      } else {
        filteredData[key] = value
      }
    }

    // 检查是否有危险内容
    const hasDanger = Object.values(filteredData).some(value =>
      typeof value === 'string' && hasDangerousContent(value)
    )

    if (hasDanger && this.config.dangerDetection.enabled) {
      event.preventDefault()
      this.showDangerWarning('表单提交包含危险内容')
      return
    }

    // 将过滤后的数据存储到表单的data属性中
    form.setAttribute('data-filtered', JSON.stringify(filteredData))
  }

  /**
   * 处理危险输入
   */
  handleDangerousInput(target, value, type) {
    const fieldName = target.name || target.id || '输入框'

    // 记录危险输入尝试
    if (this.config.dangerDetection.logAttempts) {
      this.logDangerAttempt(fieldName, value, type)
    }

    // 显示警告
    if (this.config.dangerDetection.showWarning) {
      this.showDangerWarning(`${fieldName}包含危险内容，已自动过滤`)
    }

    // 清空输入框
    target.value = ''
    target.dispatchEvent(new Event('input', { bubbles: true }))
  }

  /**
   * 显示危险警告
   */
  showDangerWarning(message) {
    console.warn('输入过滤警告:', message)
  }

  /**
   * 记录危险输入尝试
   */
  logDangerAttempt(fieldName, value, type) {
    const key = `${fieldName}_${type}`
    const attempts = this.dangerAttempts.get(key) || 0
    this.dangerAttempts.set(key, attempts + 1)

    console.warn('危险输入尝试:', {
      field: fieldName,
      type,
      value: value.substring(0, 100) + (value.length > 100 ? '...' : ''),
      attempts: attempts + 1,
      timestamp: new Date().toISOString()
    })
  }

  /**
   * 获取字段过滤模式
   */
  getFieldFilterMode(target) {
    const fieldName = (target.name || target.id || '').toLowerCase()

    // 检查严格过滤字段
    if (this.config.fieldConfig.strict.some(field => fieldName.includes(field))) {
      return 'strict'
    }

    // 检查富文本过滤字段
    if (this.config.fieldConfig.rich.some(field => fieldName.includes(field))) {
      return 'rich'
    }

    // 检查基础过滤字段
    if (this.config.fieldConfig.basic.some(field => fieldName.includes(field))) {
      return 'basic'
    }

    // 默认使用配置的默认模式
    return this.config.defaultMode
  }

  /**
   * 过滤值
   */
  filterValue(value, mode) {
    if (!value || typeof value !== 'string') {
      return value
    }

    const options = this.config.filterOptions[mode] || this.config.filterOptions.basic

    switch (mode) {
      case 'strict':
        return filterStrict(value, options)
      case 'rich':
        return filterRichText(value, options)
      case 'basic':
      default:
        return filterInput(value, options)
    }
  }

  /**
   * 批量过滤对象
   */
  filterObject(obj, customConfig = {}) {
    if (!obj || typeof obj !== 'object') {
      return obj
    }

    const result = { ...obj }
    const config = { ...this.config, ...customConfig }

    Object.keys(result).forEach(key => {
      if (typeof result[key] === 'string') {
        const filterMode = this.getFieldFilterMode({ name: key })
        result[key] = this.filterValue(result[key], filterMode)
      } else if (Array.isArray(result[key])) {
        result[key] = result[key].map(item =>
          typeof item === 'string' ? this.filterValue(item, config.defaultMode) : item
        )
      } else if (result[key] && typeof result[key] === 'object') {
        result[key] = this.filterObject(result[key], customConfig)
      }
    })

    return result
  }

  /**
   * 获取危险输入统计
   */
  getDangerStats() {
    const stats = {}
    for (const [key, count] of this.dangerAttempts.entries()) {
      stats[key] = count
    }
    return stats
  }

  /**
   * 清除危险输入统计
   */
  clearDangerStats() {
    this.dangerAttempts.clear()
  }

  /**
   * 更新配置
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig }
  }

  /**
   * 添加字段配置
   */
  addFieldConfig(fieldName, mode) {
    if (!this.config.fieldConfig[mode]) {
      this.config.fieldConfig[mode] = []
    }
    if (!this.config.fieldConfig[mode].includes(fieldName)) {
      this.config.fieldConfig[mode].push(fieldName)
    }
  }

  /**
   * 移除字段配置
   */
  removeFieldConfig(fieldName, mode) {
    if (this.config.fieldConfig[mode]) {
      const index = this.config.fieldConfig[mode].indexOf(fieldName)
      if (index > -1) {
        this.config.fieldConfig[mode].splice(index, 1)
      }
    }
  }
}

// 创建全局实例
const globalInterceptor = new InputFilterInterceptor()

/**
 * 便捷方法
 */

/**
 * 过滤输入值
 */
export const filterInputValue = (value, mode = 'basic') => {
  return globalInterceptor.filterValue(value, mode)
}

/**
 * 过滤对象
 */
export const filterInputObject = (obj, customConfig = {}) => {
  return globalInterceptor.filterObject(obj, customConfig)
}

/**
 * 获取危险输入统计
 */
export const getDangerInputStats = () => {
  return globalInterceptor.getDangerStats()
}

/**
 * 清除危险输入统计
 */
export const clearDangerInputStats = () => {
  globalInterceptor.clearDangerStats()
}

/**
 * 更新全局配置
 */
export const updateGlobalFilterConfig = (config) => {
  globalInterceptor.updateConfig(config)
}

/**
 * 添加字段配置
 */
export const addFieldFilterConfig = (fieldName, mode) => {
  globalInterceptor.addFieldConfig(fieldName, mode)
}

/**
 * 移除字段配置
 */
export const removeFieldFilterConfig = (fieldName, mode) => {
  globalInterceptor.removeFieldConfig(fieldName, mode)
}

/**
 * 检查输入是否安全
 */
export const isInputSafe = (value) => {
  return !hasDangerousContent(value)
}

/**
 * 获取输入过滤模式
 */
export const getInputFilterMode = (fieldName) => {
  return globalInterceptor.getFieldFilterMode({ name: fieldName })
}

// 导出全局拦截器实例
export default globalInterceptor

// 导出配置
export { GLOBAL_FILTER_CONFIG }

