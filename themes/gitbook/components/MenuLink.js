import SmartLink from '@/components/SmartLink'

/** The personal homepage is a static rewrite; it requires a full navigation. */
export default function MenuLink({ href, children, ...props }) {
  if (typeof href === 'string' && /^\/(?:[?#].*)?$/.test(href)) {
    return <a href={href} {...props}>{children}</a>
  }

  return <SmartLink href={href} {...props}>{children}</SmartLink>
}
