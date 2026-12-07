// 旧预览链接统一跳转至学习知识库中的代码统计。
export async function getServerSideProps() {
  return { redirect: { destination: '/skill#code-stats', permanent: false } }
}
export default function CodeStatsRedirect() { return null }
