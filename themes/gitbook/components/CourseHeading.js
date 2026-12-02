/** Course identity displayed above the chapter list, on desktop and mobile. */
export default function CourseHeading({ coursePage }) {
  const icon = coursePage?.pageIcon || ''
  const canShowIcon = icon && !/^notion:\/\//i.test(icon)

  return (
    <div className='mb-5 px-2 py-2 text-center text-2xl font-bold'>
      <span className='relative inline-block max-w-[calc(100%-4rem)] break-words align-middle'>
        {canShowIcon && (
          <span aria-hidden='true' className='absolute right-full top-1/2 mr-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center'>
            {/^(?:https?:\/\/|data:)/i.test(icon) ? (
              <img src={icon} alt='' className='h-7 w-7 object-contain' referrerPolicy='no-referrer' />
            ) : icon}
          </span>
        )}
        {coursePage?.title || coursePage?.course}
      </span>
    </div>
  )
}
