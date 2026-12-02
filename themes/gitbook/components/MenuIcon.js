/**
 * An explicitly configured icon takes precedence. The icon property accepts a
 * public image URL or a Font Awesome class; otherwise use the Notion page icon.
 */
export default function MenuIcon({ item }) {
  const configuredIcon = typeof item?.icon === 'string' ? item.icon.trim() : ''
  const pageIcon = typeof item?.pageIcon === 'string' ? item.pageIcon.trim() : ''
  const icon = configuredIcon || pageIcon

  if (!icon || /^notion:\/\//i.test(icon)) return null

  if (/^https?:\/\//i.test(icon)) {
    return (
      <img
        src={icon}
        alt=''
        aria-hidden='true'
        className='inline-block w-4 h-4 object-contain align-middle mr-2'
        loading='lazy'
        referrerPolicy='no-referrer'
      />
    )
  }

  if (configuredIcon) {
    return <i aria-hidden='true' className={`${configuredIcon} mr-2`} />
  }

  return <span aria-hidden='true' className='inline-block align-middle mr-2'>{pageIcon}</span>
}
