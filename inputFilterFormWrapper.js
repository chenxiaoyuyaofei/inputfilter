/**
 * 表单输入过滤包装�?
 * 自动为表单组件添加输入过滤功�?
 */
import { filterInputObject, isInputSafe } from './inputFilterInterceptor'

/**
 * 表单输入过滤包装器类
 */
class FormInputFilterWrapper {
  constructor(config = {}) {
    this.config = {
      // 默认过滤模式
      defaultMode: 'basic',
      // 字段过滤配置
      fieldConfig: {},
      // 是否显示警告
      showWarnings: true,
      // 是否记录日志
      logFiltering: false,
      // 是否启用自动过滤
      enabled: true,
      ...config
    }
    this.filterStats = {
      totalFiltered: 0,
      dangerousAttempts: 0,
      lastFiltered: null
    }
  }

  /**
   * 包装表单组件
   */
  wrapForm(formComponent, customConfig = {}) {
    const config = { ...this.config, ...customConfig }

    return {
      ...formComponent,
      data() {
        const originalData = formComponent.data ? formComponent.data() : {}
        return {
          ...originalData,
          inputFilterConfig: config,
          filterStats: {
            totalFiltered: 0,
            dangerousAttempts: 0,
            lastFiltered: null
          }
        }
      },
      methods: {
        ...formComponent.methods,
        ...this.getFormMethods()
      },
      created() {
        if (formComponent.created) {
          formComponent.created.call(this)
        }
        this.initFormFilter()
      },
      mounted() {
        if (formComponent.mounted) {
          formComponent.mounted.call(this)
        }
        this.addFormFilterListeners()
      }
    }
  }

  /**
   * 获取表单方法
   */
  getFormMethods() {
    return {
      /**
       * 初始化表单过�?
       */
      initFormFilter() {
        if (!this.inputFilterConfig.enabled) return

        // 设置字段过滤配置
        this.setupFieldConfig()

        // 添加表单验证规则
        this.addFormValidationRules()
      },

      /**
       * 设置字段配置
       */
      setupFieldConfig() {
        const defaultConfig = {
          // 严格过滤字段
          strict: ['username', 'name', 'title', 'code', 'number', 'id', 'phone', 'mobile'],
          // 富文本过滤字�?
          rich: ['content', 'body', 'text', 'message', 'comment', 'reply', 'detail'],
          // 基础过滤字段
          basic: ['search', 'keyword', 'query', 'filter', 'sort', 'order', 'status']
        }

        this.fieldFilterConfig = { ...defaultConfig, ...this.inputFilterConfig.fieldConfig }
      },

      /**
       * 添加表单验证规则
       */
      addFormValidationRules() {
        if (!this.formRules) {
          this.formRules = {}
        }

        // 为每个表单字段添加输入过滤验证规�?
        Object.keys(this.form || {}).forEach(fieldName => {
          if (!this.formRules[fieldName]) {
            this.formRules[fieldName] = []
          }

          // 添加输入过滤验证规则
          this.formRules[fieldName].push({
            validator: (rule, value, callback) => {
              const result = this.validateFieldInput(fieldName, value)
              if (result.isValid) {
                callback()
              } else {
                callback(new Error(result.message))
              }
            },
            trigger: 'blur'
          })
        })
      },

      /**
       * 验证字段输入
       */
      validateFieldInput(fieldName, value) {
        if (!value) {
          return { isValid: true }
        }

        // 检查是否包含危险内�?
        if (!isInputSafe(value)) {
          this.recordDangerousAttempt(fieldName, value)
          return {
            isValid: false,
            message: `${fieldName}包含危险内容，请检查输入`
          }
        }

        // 检查是否包含富文本（如果字段不允许富文本）
        const filterMode = this.getFieldFilterMode(fieldName)
        if (filterMode === 'strict' && this.hasRichText(value)) {
          return {
            isValid: false,
            message: `${fieldName}不能包含HTML标签或富文本内容`
          }
        }

        return { isValid: true }
      },

      /**
       * 获取字段过滤模式
       */
      getFieldFilterMode(fieldName) {
        const lowerFieldName = fieldName.toLowerCase()

        if (this.fieldFilterConfig.strict.some(field => lowerFieldName.includes(field))) {
          return 'strict'
        }

        if (this.fieldFilterConfig.rich.some(field => lowerFieldName.includes(field))) {
          return 'rich'
        }

        if (this.fieldFilterConfig.basic.some(field => lowerFieldName.includes(field))) {
          return 'basic'
        }

        return this.inputFilterConfig.defaultMode
      },

      /**
       * 检查是否包含富文本
       */
      hasRichText(value) {
        return /<[^>]+>/.test(value) || /&[a-zA-Z0-9#]+;/.test(value)
      },

      /**
       * 过滤表单数据
       */
      filterFormData(formData = null) {
        if (!this.inputFilterConfig.enabled) {
          return formData || this.form
        }

        const data = formData || this.form
        const filteredData = filterInputObject(data, {
          fieldConfig: this.fieldFilterConfig,
          defaultMode: this.inputFilterConfig.defaultMode
        })

        // 记录过滤统计
        this.recordFilterStats(data, filteredData)

        return filteredData
      },

      /**
       * 提交前过滤表�?
       */
      beforeFormSubmit() {
        if (!this.inputFilterConfig.enabled) {
          return true
        }

        // 过滤表单数据
        const filteredData = this.filterFormData()

        // 更新表单数据
        Object.assign(this.form, filteredData)

        // 检查是否有危险内容
        const hasDanger = Object.values(filteredData).some(value =>
          typeof value === 'string' && !isInputSafe(value)
        )

        if (hasDanger) {
          this.showFormWarning('表单包含危险内容，请检查?')
          return false
        }

        return true
      },

      /**
       * 添加表单过滤监听�?
       */
      addFormFilterListeners() {
        if (!this.inputFilterConfig.enabled) return

        // 为所有输入框添加过滤事件监听�?
        this.$nextTick(() => {
          const inputs = this.$el.querySelectorAll('input, textarea')

          inputs.forEach(input => {
            if (input.hasAttribute('data-form-filter-listener')) return

            input.setAttribute('data-form-filter-listener', 'true')

            // 添加输入事件监听�?
            input.addEventListener('input', (event) => {
              this.handleFormInput(event)
            })

            // 添加粘贴事件监听�?
            input.addEventListener('paste', (event) => {
              this.handleFormPaste(event)
            })
          })
        })
      },

      /**
       * 处理表单输入事件
       */
      handleFormInput(event) {
        const target = event.target
        const fieldName = target.name || target.id || ''
        const value = target.value

        if (!value) return

        // 检查输入安全�?
        if (!isInputSafe(value)) {
          this.showFormWarning(`${fieldName}包含危险内容，已自动过滤`)
          target.value = ''
          return
        }

        // 过滤输入
        const filterMode = this.getFieldFilterMode(fieldName)
        const filteredValue = this.filterInputValue(value, filterMode)

        // 更新输入框�?
        if (filteredValue !== value) {
          target.value = filteredValue
          this.showFormWarning(`${fieldName}输入内容已自动过滤`)
        }
      },

      /**
       * 处理表单粘贴事件
       */
      handleFormPaste(event) {
        const target = event.target
        const fieldName = target.name || target.id || ''
        const clipboardData = event.clipboardData || window.clipboardData
        const pastedText = clipboardData.getData('text')

        if (!pastedText) return

        // 检查粘贴内容安全�?
        if (!isInputSafe(pastedText)) {
          event.preventDefault()
          this.showFormWarning(`${fieldName}粘贴内容包含危险内容，已阻止`)
          return
        }

        // 过滤粘贴内容
        const filterMode = this.getFieldFilterMode(fieldName)
        const filteredText = this.filterInputValue(pastedText, filterMode)

        // 如果内容发生变化，阻止默认粘贴并使用过滤后的内容
        if (filteredText !== pastedText) {
          event.preventDefault()
          const start = target.selectionStart
          const end = target.selectionEnd
          const currentValue = target.value
          target.value = currentValue.substring(0, start) + filteredText + currentValue.substring(end)
          target.selectionStart = target.selectionEnd = start + filteredText.length
          this.showFormWarning(`${fieldName}粘贴内容已自动过滤`)
        }
      },

      /**
       * 过滤输入�?
       */
      filterInputValue(value, mode) {
        // 这里可以调用具体的过滤函�?
        // 简化实现，实际应该调用 inputFilter 模块的函�?
        switch (mode) {
          case 'strict':
            return value.replace(/<[^>]*>/g, '').replace(/&[a-zA-Z0-9#]+;/g, '')
          case 'rich':
            return value.replace(/<script[^>]*>.*?<\/script>/gi, '')
          case 'basic':
          default:
            return value.replace(/<[^>]*>/g, '').replace(/javascript:/gi, '')
        }
      },

      /**
       * 显示表单警告
       */
      showFormWarning(message) {
        if (!this.inputFilterConfig.showWarnings) return

        console.warn('表单输入过滤警告:', message)
      },

      /**
       * 记录过滤统计
       */
      recordFilterStats(originalData, filteredData) {
        this.filterStats.totalFiltered++
        this.filterStats.lastFiltered = {
          original: originalData,
          filtered: filteredData,
          timestamp: new Date().toISOString()
        }

        // 检查是否有内容被过�?
        const hasChanges = Object.keys(originalData).some(key =>
          originalData[key] !== filteredData[key]
        )

        if (hasChanges) {
          this.filterStats.dangerousAttempts++
        }
      },

      /**
       * 记录危险输入尝试
       */
      recordDangerousAttempt(fieldName, value) {
        this.filterStats.dangerousAttempts++

        if (this.inputFilterConfig.logFiltering) {
          console.warn('表单危险输入尝试:', {
            field: fieldName,
            value: value.substring(0, 100) + (value.length > 100 ? '...' : ''),
            timestamp: new Date().toISOString()
          })
        }
      },

      /**
       * 获取过滤统计
       */
      getFormFilterStats() {
        return { ...this.filterStats }
      },

      /**
       * 清除过滤统计
       */
      clearFormFilterStats() {
        this.filterStats = {
          totalFiltered: 0,
          dangerousAttempts: 0,
          lastFiltered: null
        }
      }
    }
  }
}

// 创建全局实例
const globalFormWrapper = new FormInputFilterWrapper()

/**
 * 便捷方法
 */

/**
 * 包装表单组件
 */
export const wrapFormWithFilter = (formComponent, config = {}) => {
  return globalFormWrapper.wrapForm(formComponent, config)
}

/**
 * 创建带过滤的表单组件
 */
export const createFilteredForm = (formConfig, filterConfig = {}) => {
  const baseForm = {
    data() {
      return {
        form: formConfig.formData || {},
        formRules: formConfig.formRules || {},
        ...formConfig.data
      }
    },
    methods: {
      ...formConfig.methods
    }
  }

  return wrapFormWithFilter(baseForm, filterConfig)
}

/**
 * 更新表单过滤配置
 */
export const updateFormFilterConfig = (config) => {
  globalFormWrapper.config = { ...globalFormWrapper.config, ...config }
}

/**
 * 获取表单过滤统计
 */
export const getFormFilterStats = () => {
  return globalFormWrapper.filterStats
}

/**
 * 清除表单过滤统计
 */
export const clearFormFilterStats = () => {
  globalFormWrapper.filterStats = {
    totalFiltered: 0,
    dangerousAttempts: 0,
    lastFiltered: null
  }
}

// 导出全局包装器实�?
export default globalFormWrapper
