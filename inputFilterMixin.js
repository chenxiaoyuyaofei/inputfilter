/**
 * Vue输入过滤混入
 * 自动为Vue组件添加输入过滤功能
 */

import { filterInputObject, filterInputValue, isInputSafe } from './inputFilterInterceptor'

/**
 * 输入过滤混入
 */
export const inputFilterMixin = {
  data() {
    return {
      // 输入过滤配置
      inputFilterConfig: {
        // 是否启用自动过滤
        enabled: true,
        // 默认过滤模式
        defaultMode: 'basic',
        // 字段过滤配置
        fieldConfig: {},
        // 是否显示过滤警告
        showWarnings: true,
        // 是否记录过滤日志
        logFiltering: false
      },
      // 过滤统计
      filterStats: {
        totalFiltered: 0,
        dangerousAttempts: 0,
        lastFiltered: null
      }
    }
  },

  methods: {
    /**
     * 过滤输入值
     */
    filterInput(value, fieldName = '', mode = null) {
      if (!this.inputFilterConfig.enabled || !value) {
        return value
      }

      // 确定过滤模式
      const filterMode = mode || this.getFieldFilterMode(fieldName)

      // 执行过滤
      const filteredValue = filterInputValue(value, filterMode)

      // 记录过滤统计
      this.recordFilterStats(value, filteredValue, fieldName)

      // 记录过滤日志
      if (this.inputFilterConfig.logFiltering) {
        this.logFiltering(value, filteredValue, fieldName, filterMode)
      }

      return filteredValue
    },

    /**
     * 过滤表单数据
     */
    filterFormData(formData, customConfig = {}) {
      if (!this.inputFilterConfig.enabled || !formData) {
        return formData
      }

      const config = { ...this.inputFilterConfig.fieldConfig, ...customConfig }
      return filterInputObject(formData, { fieldConfig: config })
    },

    /**
     * 检查输入是否安全
     */
    checkInputSafety(value, fieldName = '') {
      if (!value) return true

      const isSafe = isInputSafe(value)

      if (!isSafe && this.inputFilterConfig.showWarnings) {
        this.showInputWarning(fieldName || '输入内容', '包含危险内容')
      }

      return isSafe
    },

    /**
     * 获取字段过滤模式
     */
    getFieldFilterMode(fieldName) {
      if (!fieldName) return this.inputFilterConfig.defaultMode

      // 检查组件特定的字段配置
      if (this.inputFilterConfig.fieldConfig[fieldName]) {
        return this.inputFilterConfig.fieldConfig[fieldName]
      }

      // 使用默认模式
      return this.inputFilterConfig.defaultMode
    },

    /**
     * 设置字段过滤模式
     */
    setFieldFilterMode(fieldName, mode) {
      this.inputFilterConfig.fieldConfig[fieldName] = mode
    },

    /**
     * 批量设置字段过滤模式
     */
    setFieldsFilterMode(fieldsConfig) {
      Object.assign(this.inputFilterConfig.fieldConfig, fieldsConfig)
    },

    /**
     * 启用/禁用输入过滤
     */
    toggleInputFilter(enabled = null) {
      this.inputFilterConfig.enabled = enabled !== null ? enabled : !this.inputFilterConfig.enabled
    },

    /**
     * 更新输入过滤配置
     */
    updateInputFilterConfig(config) {
      Object.assign(this.inputFilterConfig, config)
    },

    /**
     * 记录过滤统计
     */
    recordFilterStats(originalValue, filteredValue, fieldName) {
      this.filterStats.totalFiltered++
      this.filterStats.lastFiltered = {
        field: fieldName,
        original: originalValue,
        filtered: filteredValue,
        timestamp: new Date().toISOString()
      }

      if (originalValue !== filteredValue) {
        this.filterStats.dangerousAttempts++
      }
    },

    /**
     * 记录过滤日志
     */
    logFiltering(originalValue, filteredValue, fieldName, mode) {
      console.log('输入过滤日志:', {
        component: this.$options.name || 'Unknown',
        field: fieldName,
        mode,
        original: originalValue.substring(0, 100) + (originalValue.length > 100 ? '...' : ''),
        filtered: filteredValue.substring(0, 100) + (filteredValue.length > 100 ? '...' : ''),
        changed: originalValue !== filteredValue,
        timestamp: new Date().toISOString()
      })
    },

    /**
     * 显示输入警告
     */
    showInputWarning(fieldName, message) {
      const warningMessage = `${fieldName}: ${message}`

      console.warn('输入过滤警告:', warningMessage)
    },

    /**
     * 获取过滤统计
     */
    getFilterStats() {
      return { ...this.filterStats }
    },

    /**
     * 清除过滤统计
     */
    clearFilterStats() {
      this.filterStats = {
        totalFiltered: 0,
        dangerousAttempts: 0,
        lastFiltered: null
      }
    },

    /**
     * 输入事件处理器（用于模板中）
     */
    onInputFilter(event, fieldName = '', mode = null) {
      const target = event.target
      const value = target.value

      // 检查输入安全性
      if (!this.checkInputSafety(value, fieldName)) {
        target.value = ''
        return
      }

      // 过滤输入
      const filteredValue = this.filterInput(value, fieldName, mode)

      // 更新输入框值
      if (filteredValue !== value) {
        target.value = filteredValue
        // 触发input事件
        target.dispatchEvent(new Event('input', { bubbles: true }))
      }
    },

    /**
     * 粘贴事件处理器（用于模板中）
     */
    onPasteFilter(event, fieldName = '', mode = null) {
      const target = event.target
      const clipboardData = event.clipboardData || window.clipboardData
      const pastedText = clipboardData.getData('text')

      if (!pastedText) return

      // 检查粘贴内容安全性
      if (!this.checkInputSafety(pastedText, fieldName)) {
        event.preventDefault()
        return
      }

      // 过滤粘贴内容
      const filteredText = this.filterInput(pastedText, fieldName, mode)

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
    },
    /**
     * 添加输入过滤监听器
     */
    addInputFilterListeners() {
      if (!this.inputFilterConfig.enabled) return

      // 查找所有输入框
      const el = this.$el
      // 如果el 没有 querySelectorAll属性
      if (!el.querySelectorAll) return
      const inputs = this.$el.querySelectorAll('input, textarea')

      inputs.forEach(input => {
        // 避免重复添加监听器
        if (input.hasAttribute('data-filter-listener')) return

        input.setAttribute('data-filter-listener', 'true')

        // 添加输入事件监听器
        input.addEventListener('input', (event) => {
          const fieldName = input.name || input.id || ''
          this.onInputFilter(event, fieldName)
        })

        // 添加粘贴事件监听器
        input.addEventListener('paste', (event) => {
          const fieldName = input.name || input.id || ''
          this.onPasteFilter(event, fieldName)
        })
      })
    }
  },

  /**
   * 组件挂载时初始化
   */
  mounted() {
    // 为所有输入框添加过滤事件监听器
    this.addInputFilterListeners()
  },

  /**
   * 组件更新后重新添加监听器
   */
  updated() {
    this.addInputFilterListeners()
  }
}

/**
 * 表单输入过滤混入
 * 专门用于表单组件的输入过滤
 */
export const formInputFilterMixin = {
  mixins: [inputFilterMixin],

  data() {
    return {
      // 表单字段过滤配置
      formFieldConfig: {
        // 默认字段配置
        default: 'basic',
        // 特定字段配置
        fields: {}
      }
    }
  },

  methods: {
    ...inputFilterMixin.methods,

    /**
     * 提交前过滤表单数据
     */
    beforeFormSubmit() {
      if (!this.inputFilterConfig.enabled) return

      // 过滤表单数据
      const filteredData = this.filterFormData(this.form, this.formFieldConfig.fields)

      // 更新表单数据
      Object.assign(this.form, filteredData)

      // 检查是否有危险内容
      const hasDanger = Object.values(filteredData).some(value =>
        typeof value === 'string' && !isInputSafe(value)
      )

      if (hasDanger) {
        this.showInputWarning('表单', '包含危险内容，请检查输入')
        return false
      }

      return true
    },

    /**
     * 设置表单字段过滤模式
     */
    setFormFieldFilter(fieldName, mode) {
      this.formFieldConfig.fields[fieldName] = mode
    },

    /**
     * 批量设置表单字段过滤模式
     */
    setFormFieldsFilter(fieldsConfig) {
      Object.assign(this.formFieldConfig.fields, fieldsConfig)
    },

    /**
     * 获取表单字段过滤模式
     */
    getFormFieldFilterMode(fieldName) {
      return this.formFieldConfig.fields[fieldName] || this.formFieldConfig.default
    }
  }
}

/**
 * 表格输入过滤混入
 * 专门用于表格组件的输入过滤
 */
export const tableInputFilterMixin = {
  mixins: [inputFilterMixin],

  data() {
    return {
      // 表格列过滤配置
      tableColumnConfig: {
        // 默认列配置
        default: 'basic',
        // 特定列配置
        columns: {}
      }
    }
  },

  methods: {
    ...inputFilterMixin.methods,

    /**
     * 过滤表格数据
     */
    filterTableData(tableData) {
      if (!this.inputFilterConfig.enabled || !tableData) {
        return tableData
      }

      return tableData.map(row => {
        const filteredRow = { ...row }

        Object.keys(filteredRow).forEach(key => {
          if (typeof filteredRow[key] === 'string') {
            const mode = this.getTableColumnFilterMode(key)
            filteredRow[key] = this.filterInput(filteredRow[key], key, mode)
          }
        })

        return filteredRow
      })
    },

    /**
     * 设置表格列过滤模式
     */
    setTableColumnFilter(columnName, mode) {
      this.tableColumnConfig.columns[columnName] = mode
    },

    /**
     * 批量设置表格列过滤模式
     */
    setTableColumnsFilter(columnsConfig) {
      Object.assign(this.tableColumnConfig.columns, columnsConfig)
    },

    /**
     * 获取表格列过滤模式
     */
    getTableColumnFilterMode(columnName) {
      return this.tableColumnConfig.columns[columnName] || this.tableColumnConfig.default
    }
  }
}

// 导出所有混入
export default {
  inputFilterMixin,
  formInputFilterMixin,
  tableInputFilterMixin
}
