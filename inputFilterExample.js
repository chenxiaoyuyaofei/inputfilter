/**
 * 输入过滤工具使用示例
 * 演示如何使用输入过滤功能防止富文本输入攻击和XSS攻击
 */

import {
  filterInput,
  filterRichText,
  filterStrict,
  getFilterStats,
  hasDangerousContent,
  hasRichText
} from './inputFilter'

import {
  filterFormData,
  filterObjectFields,
  safeInput,
  validateAndFilter
} from '../utils'

import { validate } from '../rules'

// ==================== 基础使用示例 ====================

/**
 * 示例1: 基础输入过滤
 */
export const basicFilterExample = () => {
  console.log('=== 基础输入过滤示例 ===')

  const dangerousInput = '<script>alert("XSS攻击")</script>正常文本内容'
  const filteredInput = filterInput(dangerousInput)

  console.log('原始输入:', dangerousInput)
  console.log('过滤后:', filteredInput)
  console.log('是否包含危险内容:', hasDangerousContent(dangerousInput))
  console.log('是否包含富文本:', hasRichText(dangerousInput))

  // 使用统计信息
  const stats = getFilterStats(dangerousInput, filteredInput)
  console.log('过滤统计:', stats)
}

/**
 * 示例2: 富文本过滤
 */
export const richTextFilterExample = () => {
  console.log('=== 富文本过滤示例 ===')

  const richTextInput = '<p>这是段落</p><script>alert("危险")</script><b>粗体文本</b>'
  const filteredInput = filterRichText(richTextInput, {
    allowedTags: ['p', 'b', 'i', 'br'],
    maxLength: 100
  })

  console.log('原始输入:', richTextInput)
  console.log('过滤后:', filteredInput)
}

/**
 * 示例3: 严格过滤
 */
export const strictFilterExample = () => {
  console.log('=== 严格过滤示例 ===')

  const mixedInput = '<p>HTML标签</p>&nbsp;HTML实体<script>脚本</script>'
  const filteredInput = filterStrict(mixedInput, {
    maxLength: 50,
    removeSpecialChars: true
  })

  console.log('原始输入:', mixedInput)
  console.log('过滤后:', filteredInput)
}

// ==================== 表单处理示例 ====================

/**
 * 示例4: 表单数据过滤
 */
export const formDataFilterExample = () => {
  console.log('=== 表单数据过滤示例 ===')

  const formData = {
    name: '<script>alert("XSS")</script>张三',
    description: '<p>这是描述</p><script>危险代码</script>',
    email: 'user@example.com',
    phone: '13800138000',
    content: '<b>重要内容</b><iframe src="evil.com"></iframe>'
  }

  // 配置字段过滤规则
  const fieldConfig = {
    name: { type: 'strict', options: { maxLength: 20 } },
    description: { type: 'rich', options: { allowedTags: ['p', 'br'] } },
    content: { type: 'basic', options: { maxLength: 200 } }
  }

  const filteredFormData = filterFormData(formData, fieldConfig)

  console.log('原始表单数据:', formData)
  console.log('过滤后表单数据:', filteredFormData)
}

/**
 * 示例5: 对象字段批量过滤
 */
export const objectFieldsFilterExample = () => {
  console.log('=== 对象字段批量过滤示例 ===')

  const userData = {
    id: 1,
    username: '<script>alert("XSS")</script>admin',
    nickname: '<b>管理员</b>',
    bio: '<p>个人简介</p><script>恶意代码</script>',
    email: 'admin@example.com'
  }

  const filteredData = filterObjectFields(
    userData,
    ['username', 'nickname', 'bio'],
    'basic',
    { maxLength: 50 }
  )

  console.log('原始用户数据:', userData)
  console.log('过滤后用户数据:', filteredData)
}

// ==================== 验证规则示例 ====================

/**
 * 示例6: 使用验证规则
 */
export const validationRulesExample = () => {
  console.log('=== 验证规则示例 ===')

  const testInputs = [
    '<script>alert("XSS")</script>',
    '<p>正常HTML</p>',
    '纯文本内容',
    '包含<script>标签的内容'
  ]

  testInputs.forEach((input, index) => {
    console.log(`\n测试输入 ${index + 1}:`, input)

    // 使用isSafeInput规则
    const safeResult = validate('安全输入', input, 'isSafeInput')
    console.log('安全输入验证:', safeResult || '通过')

    // 使用isNoRichText规则
    const richTextResult = validate('富文本检查', input, 'isNoRichText')
    console.log('富文本检查:', richTextResult || '通过')

    // 使用isNoScript规则
    const scriptResult = validate('脚本检查', input, 'isNoScript')
    console.log('脚本检查:', scriptResult || '通过')
  })
}

// ==================== 组合验证和过滤示例 ====================

/**
 * 示例7: 验证和过滤组合
 */
export const validateAndFilterExample = () => {
  console.log('=== 验证和过滤组合示例 ===')

  const testInputs = [
    '<script>alert("XSS")</script>正常内容',
    '<p>富文本内容</p>',
    '纯文本内容',
    '超长内容'.repeat(100)
  ]

  testInputs.forEach((input, index) => {
    console.log(`\n测试输入 ${index + 1}:`, input.substring(0, 50) + '...')

    const result = validateAndFilter(input, {
      filterType: 'basic',
      filterOptions: { maxLength: 100 },
      maxLength: 50,
      required: true,
      customValidator: (value) => {
        if (value.includes('测试')) {
          return '不能包含"测试"字样'
        }
        return true
      }
    })

    console.log('验证结果:', result)
  })
}

// ==================== Vue组件使用示例 ====================

/**
 * 示例8: Vue组件中的使用
 */
export const vueComponentExample = {
  data() {
    return {
      form: {
        title: '',
        content: '',
        description: ''
      },
      formRules: {
        title: [
          { required: true, message: '请输入标题', trigger: 'blur' },
          { validator: (rule, value, callback) => {
            const result = validate('标题', value, 'isSafeInput')
            if (result) {
              callback(new Error(result))
            } else {
              callback()
            }
          },
trigger: 'blur' }
        ],
        content: [
          { validator: (rule, value, callback) => {
            const result = validate('内容', value, 'isNoRichText')
            if (result) {
              callback(new Error(result))
            } else {
              callback()
            }
          },
trigger: 'blur' }
        ]
      }
    }
  },

  methods: {
    // 输入时实时过滤
    onInputFilter(field, value) {
      this.form[field] = safeInput(value, { maxLength: 200 })
    },

    // 提交前最终过滤
    beforeSubmit() {
      const fieldConfig = {
        title: { type: 'strict', options: { maxLength: 50 } },
        content: { type: 'basic', options: { maxLength: 1000 } },
        description: { type: 'rich', options: { allowedTags: ['p', 'br'] } }
      }

      this.form = filterFormData(this.form, fieldConfig)
    },

    // 表单提交
    submitForm() {
      this.beforeSubmit()

      // 验证表单
      this.$refs.form.validate((valid) => {
        if (valid) {
          console.log('提交的表单数据:', this.form)
          // 执行提交逻辑
        } else {
          console.log('表单验证失败')
        }
      })
    }
  }
}

// ==================== 实际应用场景示例 ====================

/**
 * 示例9: 评论系统过滤
 */
export const commentSystemExample = () => {
  console.log('=== 评论系统过滤示例 ===')

  const comments = [
    '<script>alert("XSS攻击")</script>这是一条正常评论',
    '<p>支持HTML的评论</p><b>粗体文本</b>',
    '纯文本评论内容',
    '<iframe src="evil.com"></iframe>恶意内容'
  ]

  comments.forEach((comment, index) => {
    console.log(`\n评论 ${index + 1}:`, comment)

    // 评论系统通常使用基础过滤，只保留基本格式
    const filteredComment = filterInput(comment, {
      maxLength: 500,
      removeHtmlTags: true,
      removeDangerousPatterns: true
    })

    console.log('过滤后评论:', filteredComment)

    // 检查是否包含危险内容
    if (hasDangerousContent(comment)) {
      console.log('⚠️ 检测到危险内容，已过滤')
    }
  })
}

/**
 * 示例10: 用户输入实时过滤
 */
export const realTimeFilterExample = () => {
  console.log('=== 实时过滤示例 ===')

  // 模拟用户输入事件
  const handleInput = (inputValue) => {
    console.log('用户输入:', inputValue)

    // 实时检测
    if (hasDangerousContent(inputValue)) {
      console.log('⚠️ 检测到危险内容，建议用户修改')
      return false
    }

    if (hasRichText(inputValue)) {
      console.log('ℹ️ 检测到富文本内容')
    }

    // 实时过滤
    const filteredValue = safeInput(inputValue, { maxLength: 100 })
    console.log('过滤后值:', filteredValue)

    return filteredValue
  }

  // 测试输入
  const testInputs = [
    '正常输入',
    '<script>alert("XSS")</script>',
    '<p>HTML内容</p>',
    '超长内容'.repeat(50)
  ]

  testInputs.forEach(handleInput)
}

// ==================== 导出所有示例 ====================

export const runAllExamples = () => {
  console.log('开始运行所有输入过滤示例...\n')

  basicFilterExample()
  console.log('\n' + '='.repeat(50) + '\n')

  richTextFilterExample()
  console.log('\n' + '='.repeat(50) + '\n')

  strictFilterExample()
  console.log('\n' + '='.repeat(50) + '\n')

  formDataFilterExample()
  console.log('\n' + '='.repeat(50) + '\n')

  objectFieldsFilterExample()
  console.log('\n' + '='.repeat(50) + '\n')

  validationRulesExample()
  console.log('\n' + '='.repeat(50) + '\n')

  validateAndFilterExample()
  console.log('\n' + '='.repeat(50) + '\n')

  commentSystemExample()
  console.log('\n' + '='.repeat(50) + '\n')

  realTimeFilterExample()

  console.log('\n所有示例运行完成！')
}

// 如果直接运行此文件，则执行所有示例
if (typeof window === 'undefined' && require.main === module) {
  runAllExamples()
}
