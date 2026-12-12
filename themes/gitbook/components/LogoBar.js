import { siteConfig } from '@/lib/config'

/**
 * Logo区域
 * @param {*} props
 * @returns
 */
export default function LogoBar(props) {
  const { siteInfo } = props
  return (
    <div id='logo-wrapper' className='flex shrink-0 items-center mr-2'>
      <a
        href={siteInfo?.link || '/'}
        className='flex items-center whitespace-nowrap text-lg font-bold md:text-xl 2xl:text-2xl dark:text-gray-200'>
        <span aria-hidden='true' className='mr-2 hidden text-xl leading-none md:inline-block 2xl:text-2xl'>🐍</span>
        {siteInfo?.title || siteConfig('TITLE')}
      </a>
    </div>
  )
}
