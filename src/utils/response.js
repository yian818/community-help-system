/**
 * 统一接口响应格式
 */

/**
 * 成功响应
 * @param {Object} data - 响应数据
 * @param {string} message - 响应消息
 * @param {number} code - 响应状态码
 * @returns {Object} 统一格式的响应对象
 */
function success(data = null, message = '操作成功', code = 200) {
  return {
    code,
    message,
    data,
    timestamp: new Date().toISOString()
  };
}

/**
 * 错误响应
 * @param {string} message - 错误消息
 * @param {number} code - 错误状态码
 * @param {Object} errors - 详细错误信息
 * @returns {Object} 统一格式的错误响应对象
 */
function error(message = '操作失败', code = 500, errors = null) {
  return {
    code,
    message,
    errors,
    timestamp: new Date().toISOString()
  };
}

/**
 * 分页响应
 * @param {Array} list - 数据列表
 * @param {number} total - 总记录数
 * @param {number} page - 当前页码
 * @param {number} pageSize - 每页大小
 * @param {string} message - 响应消息
 * @returns {Object} 统一格式的分页响应对象
 */
function paginate(list = [], total = 0, page = 1, pageSize = 10, message = '查询成功') {
  const totalPages = Math.ceil(total / pageSize) || 0;
  return {
    code: 200,
    message,
    data: {
      list,
      pagination: {
        page,
        pageSize,
        total,
        totalPages
      }
    },
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  success,
  error,
  paginate
};