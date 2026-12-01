// Course-specific selects share a data source but must not share options.
const chapterFields = {
  'Python 编程': '章节选择',
  '点云处理': '点云处理章节',
  'C++ 程序设计': 'C++章节',
  '数据库技术': '数据库技术章节',
  '深度学习': '深度学习章节',
  '机械臂与具身智能': '机械臂与具身智能章节'
}

export function applyCourseDefaults(properties, createdTime) {
  if (!properties.node_type) return properties
  const field = chapterFields[properties.course]
  const selection = field && properties[field]
  const chapter = Array.isArray(selection) ? selection[0] : selection
  properties.chapter = chapter || properties.chapter || (properties.node_type === '章节' ? properties.title : '') || ''
  // Explicitly entered values always win. Existing records without a node type
  // keep their original NotionNext behaviour.
  if (!properties.type) properties.type = properties.node_type === '课程' ? 'Page' : 'Post'
  // Stable ID-based URL when no override is supplied; keep existing URLs intact.
  if (!String(properties.slug || '').trim()) properties.slug = properties.id
  const rawOrder = properties.order
  const order = rawOrder == null || rawOrder === '' ? NaN : Number(rawOrder)
  const time = Number(new Date(createdTime))
  properties.order = Number.isFinite(order) ? order : (Number.isFinite(time) ? time : 0)
  return properties
}
