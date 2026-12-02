/** Course identity displayed above the chapter list, on desktop and mobile. */
export default function CourseHeading({ coursePage }) {
  const icon = coursePage?.pageIcon || ''
  const canShowIcon = icon && !/^notion:\/\//i.test(icon)

  return (
    <div className='mb-5 flex items-center justify-center gap-2 px-2 py-2 text-center text-xl font-bold'>
      {canShowIcon && (
        /^https?:\/\//i.test(icon) ? (
          <img src={icon} alt='' aria-hidden='true' className='h-6 w-6 shrink-0 object-contain' referrerPolicy='no-referrer' />
        ) : (
          <span aria-hidden='true' className='shrink-0'>{icon}</span>
        )
      )}
      <span className='min-w-0 break-words'>{coursePage?.title || coursePage?.course}</span>
    </div>
  )
}
