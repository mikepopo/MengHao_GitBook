// Prefer the current page's course: manually set and generated slugs need not
// start with the course slug. Fall back to the prefix for course landing pages.
export function resolveCourse(coursePages = [], pathname = '', post = null, navPages = []) {
  const normalize = value => {
    if (!value) return ''
    try { return decodeURIComponent(String(value).split('?')[0]).replace(/\/+$/, '') } catch { return String(value).split('?')[0].replace(/\/+$/, '') }
  }
  const path = normalize(pathname)
  if (!path) return undefined
  const navPage = navPages.find(page => normalize(page.href) === path)
  const name = post?.course || navPage?.course
  return coursePages.find(course => name && course.course === name) ||
    coursePages.find(course => normalize(course.href || `/${course.slug}`) === path) ||
    coursePages.find(course => course.slug === path.split('/').filter(Boolean)[0])
}
