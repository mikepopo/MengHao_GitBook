import { siteConfig } from '@/lib/config'

/**
 * Logo区域
 * @param {*} props
 * @returns
 */
export default function LogoBar(props) {
  const { siteInfo } = props
  return (
    <div id='logo-wrapper' className='w-full flex items-center mr-2'>
      <a
        href={siteInfo?.link || '/'}
        className='flex text-lg font-bold md:text-2xl dark:text-gray-200 items-center'>
        <span aria-hidden='true' className='mr-2 hidden text-2xl leading-none md:inline-block'>🐍</span>
        {siteInfo?.title || siteConfig('TITLE')}
      </a>
    </div>
  )
}
