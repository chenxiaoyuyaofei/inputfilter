/**
 * 输入过滤全局初始化
 * 统一启用所有输入过滤功能，为历史功能提供全局保护
 */

import axios from 'axios'
import Vue from 'vue'
import { customFilter, inputFilter, richTextFilter, safeInput, strictFilter } from './inputFilterDirective'
import { createAxiosInterceptors, updateHttpFilterConfig } from './inputFilterHttpInterceptor'
import { updateGlobalFilterConfig } from './inputFilterInterceptor'
import { inputFilterMixin } from './inputFilterMixin'

/**
 * 全局输入过滤初始化配置
 */
const INIT_CONFIG = {
  // 是否启用全局拦截器
  enableGlobalInterceptor: true,

  // 是否启用HTTP拦截器
  enableHttpInterceptor: true,

  // 是否注册Vue指令
  registerVueDirectives: true,

  // 是否注册Vue混入
  registerVueMixins: true,

  // 是否自动为现有组件添加过滤
  autoWrapExistingComponents: true,

  // 全局过滤配置
  globalConfig: {
    defaultMode: 'basic',
    dangerDetection: {
      enabled: true,
      showWarning: true,
      logAttempts: true
    },
    fieldConfig: {
      strict: [
        'username', 'name', 'title', 'code', 'number', 'id', 'phone', 'mobile',
        'email', 'address', 'remark', 'note', 'description', 'memo'
      ],
      rich: [
        'content', 'body', 'text', 'message', 'comment', 'reply', 'detail',
        'summary', 'introduction', 'instruction', 'help'
      ],
      basic: [
        'search', 'keyword', 'query', 'filter', 'sort', 'order', 'status',
        'type', 'category', 'tag', 'label', 'value', 'data'
      ]
    }
  },

  // HTTP过滤配置
  httpConfig: {
    enabled: true,
    methods: ['POST', 'PUT', 'PATCH'],
    excludeUrls: [
      /\/upload\//,
      /\/file\//,
      /\/image\//,
      /\/download\//,
      /\/export\//,
      /\/import\//
    ]
  }
}

/**
 * 输入过滤全局初始化类
 */
class InputFilterInitializer {
  constructor(config = {}) {
    this.config = { ...INIT_CONFIG, ...config }
    this.initialized = false
    this.originalComponents = new Map()
  }

  /**
   * 初始化所有输入过滤功能
   */
  init() {
    if (this.initialized) {
      console.warn('输入过滤已经初始化，跳过重复初始化')
      return
    }

    console.log('开始初始化全局输入过滤功能...')

    try {
      // 1. 更新全局配置
      this.updateGlobalConfigs()

      // 2. 注册Vue指令
      if (this.config.registerVueDirectives) {
        this.registerVueDirectives()
      }

      // 3. 注册Vue混入
      if (this.config.registerVueMixins) {
        this.registerVueMixins()
      }

      // 4. 初始化HTTP拦截器
      if (this.config.enableHttpInterceptor) {
        this.initHttpInterceptor()
      }

      // 5. 自动包装现有组件
      if (this.config.autoWrapExistingComponents) {
        this.autoWrapExistingComponents()
      }

      // 6. 添加全局样式
      this.addGlobalStyles()

      this.initialized = true
      console.log('全局输入过滤功能初始化完成')
    } catch (error) {
      console.error('输入过滤初始化失败:', error)
      throw error
    }
  }

  /**
   * 更新全局配置
   */
  updateGlobalConfigs() {
    // 更新全局过滤配置
    updateGlobalFilterConfig(this.config.globalConfig)

    // 更新HTTP过滤配置
    updateHttpFilterConfig(this.config.httpConfig)
  }

  /**
   * 注册Vue指令
   */
  registerVueDirectives() {
    // 注册输入过滤指令
    Vue.directive('input-filter', inputFilter)
    Vue.directive('rich-text-filter', richTextFilter)
    Vue.directive('strict-filter', strictFilter)
    Vue.directive('safe-input', safeInput)
    Vue.directive('custom-filter', customFilter)

    console.log('Vue输入过滤指令注册完成')
  }

  /**
   * 注册Vue混入
   */
  registerVueMixins() {
    // 注册全局混入
    Vue.mixin(inputFilterMixin)

    console.log('Vue输入过滤混入注册完成')
  }

  /**
   * 初始化HTTP拦截器
   */
  initHttpInterceptor() {
    // 检查是否有axios实例
    if (typeof axios !== 'undefined') {
      createAxiosInterceptors(axios)
      console.log('Axios输入过滤拦截器初始化完成')
    } else {
      console.warn('未找到axios实例，跳过HTTP拦截器初始化')
    }
  }

  /**
   * 自动包装现有组件
   */
  autoWrapExistingComponents() {
    // 为所有现有的Vue组件添加输入过滤功能
    this.wrapExistingComponents()

    // 监听新组件的创建
    this.watchNewComponents()
  }

  /**
   * 包装现有组件
   */
  wrapExistingComponents() {
    // 查找所有输入框并添加过滤
    this.addFilterToExistingInputs()

    // 查找所有表单并添加过滤
    this.addFilterToExistingForms()
  }

  /**
   * 为现有输入框添加过滤
   */
  addFilterToExistingInputs() {
    if (typeof document === 'undefined') return

    const inputs = document.querySelectorAll('input, textarea')

    inputs.forEach(input => {
      if (input.hasAttribute('data-global-filter')) return

      input.setAttribute('data-global-filter', 'true')

      // 添加输入事件监听器
      input.addEventListener('input', (event) => {
        this.handleGlobalInput(event)
      })

      // 添加粘贴事件监听器
      input.addEventListener('paste', (event) => {
        this.handleGlobalPaste(event)
      })
    })

    console.log(`为 ${inputs.length} 个现有输入框添加了全局过滤`)
  }

  /**
   * 为现有表单添加过滤
   */
  addFilterToExistingForms() {
    if (typeof document === 'undefined') return

    const forms = document.querySelectorAll('form')

    forms.forEach(form => {
      if (form.hasAttribute('data-global-form-filter')) return

      form.setAttribute('data-global-form-filter', 'true')

      // 添加表单提交事件监听器
      form.addEventListener('submit', (event) => {
        this.handleGlobalFormSubmit(event)
      })
    })

    console.log(`为 ${forms.length} 个现有表单添加了全局过滤`)
  }

  /**
   * 监听新组件
   */
  watchNewComponents() {
    if (typeof document === 'undefined') return

    // 使用MutationObserver监听DOM变化
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            this.processNewNode(node)
          }
        })
      })
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true
    })
  }

  /**
   * 处理新添加的节点
   */
  processNewNode(node) {
    // 为新输入框添加过滤
    const inputs = node.querySelectorAll ? node.querySelectorAll('input, textarea') : []
    inputs.forEach(input => {
      if (!input.hasAttribute('data-global-filter')) {
        input.setAttribute('data-global-filter', 'true')
        input.addEventListener('input', (event) => this.handleGlobalInput(event))
        input.addEventListener('paste', (event) => this.handleGlobalPaste(event))
      }
    })

    // 为新表单添加过滤
    const forms = node.querySelectorAll ? node.querySelectorAll('form') : []
    forms.forEach(form => {
      if (!form.hasAttribute('data-global-form-filter')) {
        form.setAttribute('data-global-form-filter', 'true')
        form.addEventListener('submit', (event) => this.handleGlobalFormSubmit(event))
      }
    })
  }

  /**
   * 处理全局输入事件
   */
  handleGlobalInput(event) {
    const target = event.target
    const value = target.value

    if (!value) return

    // 简单的危险内容检测
    if (this.containsDangerousContent(value)) {
      this.showGlobalWarning('输入包含危险内容，已自动过滤')
      target.value = ''
      return
    }

    // 简单的HTML标签过滤
    const filteredValue = this.filterHtmlTags(value)

    if (filteredValue !== value) {
      target.value = filteredValue
      this.showGlobalWarning('输入内容已自动过滤')
    }
  }

  /**
   * 处理全局粘贴事件
   */
  handleGlobalPaste(event) {
    const target = event.target
    const clipboardData = event.clipboardData || window.clipboardData
    const pastedText = clipboardData.getData('text')

    if (!pastedText) return

    // 检查粘贴内容
    if (this.containsDangerousContent(pastedText)) {
      event.preventDefault()
      this.showGlobalWarning('粘贴内容包含危险内容，已阻止')
      return
    }

    // 过滤粘贴内容
    const filteredText = this.filterHtmlTags(pastedText)

    if (filteredText !== pastedText) {
      event.preventDefault()
      const start = target.selectionStart
      const end = target.selectionEnd
      const currentValue = target.value
      target.value = currentValue.substring(0, start) + filteredText + currentValue.substring(end)
      target.selectionStart = target.selectionEnd = start + filteredText.length
      this.showGlobalWarning('粘贴内容已自动过滤')
    }
  }

  /**
   * 处理全局表单提交事件
   */
  handleGlobalFormSubmit(event) {
    const form = event.target
    const formData = new FormData(form)

    // 检查表单数据是否包含危险内容
    for (const [, value] of formData.entries()) {
      if (typeof value === 'string' && this.containsDangerousContent(value)) {
        event.preventDefault()
        this.showGlobalWarning('表单包含危险内容，请检查输入')
        return
      }
    }
  }

  /**
   * 检查是否包含危险内容
   */
  containsDangerousContent(value) {
    const dangerousPatterns = [
      /<script[^>]*>.*?<\/script>/gi,
      /<iframe[^>]*>.*?<\/iframe>/gi,
      /javascript:/gi,
      /vbscript:/gi,
      /on\w+\s*=/gi
    ]

    return dangerousPatterns.some(pattern => pattern.test(value))
  }

  /**
   * 过滤HTML标签
   */
  filterHtmlTags(value) {
    return value.replace(/<[^>]*>/g, '')
  }

  /**
   * 显示全局警告
   */
  showGlobalWarning(message) {
    console.warn('全局输入过滤警告:', message)
  }

  /**
   * 添加全局样式
   */
  addGlobalStyles() {
    if (typeof document === 'undefined') return

    const style = document.createElement('style')
    style.textContent = `
      /* 输入过滤相关样式 */
      [data-global-filter] {
        position: relative;
      }
      
      [data-global-filter]:focus {
        border-color: #409EFF;
        box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
      }
      
      [data-global-form-filter] {
        position: relative;
      }
      
      /* 过滤警告样式 */
      .input-filter-warning {
        color: #E6A23C;
        font-size: 12px;
        margin-top: 4px;
      }
      
      /* 危险输入样式 */
      .input-filter-danger {
        border-color: #F56C6C !important;
        box-shadow: 0 0 0 2px rgba(245, 108, 108, 0.2) !important;
      }
    `

    document.head.appendChild(style)
  }

  /**
   * 获取初始化状态
   */
  getStatus() {
    return {
      initialized: this.initialized,
      config: this.config
    }
  }

  /**
   * 更新配置
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig }

    if (this.initialized) {
      this.updateGlobalConfigs()
    }
  }

  /**
   * 销毁初始化器
   */
  destroy() {
    // 移除事件监听器
    if (typeof document !== 'undefined') {
      const inputs = document.querySelectorAll('[data-global-filter]')
      inputs.forEach(input => {
        input.removeAttribute('data-global-filter')
      })

      const forms = document.querySelectorAll('[data-global-form-filter]')
      forms.forEach(form => {
        form.removeAttribute('data-global-form-filter')
      })
    }

    this.initialized = false
    console.log('输入过滤初始化器已销毁')
  }
}

// 创建全局实例
const globalInitializer = new InputFilterInitializer()

/**
 * 初始化全局输入过滤
 */
export const initGlobalInputFilter = (config = {}) => {
  return globalInitializer.init()
}

/**
 * 获取初始化状态
 */
export const getInputFilterStatus = () => {
  return globalInitializer.getStatus()
}

/**
 * 更新初始化配置
 */
export const updateInputFilterInitConfig = (config) => {
  globalInitializer.updateConfig(config)
}

/**
 * 销毁输入过滤
 */
export const destroyInputFilter = () => {
  globalInitializer.destroy()
}

// 自动初始化（可选）
if (typeof window !== 'undefined') {
  // 在DOM加载完成后自动初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initGlobalInputFilter()
    })
  } else {
    // DOM已经加载完成，立即初始化
    initGlobalInputFilter()
  }
}

// 导出全局初始化器实例
export default globalInitializer
