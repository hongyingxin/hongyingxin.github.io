// import { defineConfig } from 'vitepress'

import fs from 'node:fs'

// 导入生成配置工具方法
import { defineConfig, getThemeConfig } from '@sugarat/theme/node'

// 主题独有配置，所有配置项，详见文档: https://theme.sugarat.top/
const blogThemeConfig = getThemeConfig({
  // pnpm 环境下 npx 可能找不到 pagefind，显式指定索引命令
  search: {
    indexingCommand: 'pnpm exec pagefind --site docs/.vitepress/dist --exclude-selectors "div.aside, a.header-anchor"',
  },
  // 关闭深色模式过渡动画
  darkTransition: false,
  // 友情链接
  friend: [
    {
      nickname: '粥里有勺糖',
      des: '你的指尖用于改变世界的力量',
      avatar:
        'https://img.cdn.sugarat.top/mdImg/MTY3NDk5NTE2NzAzMA==674995167030',
      url: 'https://theme.sugarat.top/'
    },
  ],
  // 开启 Mermaid渲染
   mermaid: true
})

export default defineConfig({
  // 继承博客主题配置
  extends: blogThemeConfig,
  lang: 'zh-CN',
  base: '/',
  title: "三寸光阴一个鑫",
  description: "个人技术博客",
  
  // 忽略死链接检查
  ignoreDeadLinks: false,

  // 为 @vitejs/plugin-vue 提供 fs，编译 node_modules 内 .vue 的 TypeScript 类型时需要
  vue: {
    script: {
      fs: {
        fileExists: (file: string) => fs.existsSync(file),
        readFile: (file: string) => fs.readFileSync(file, 'utf-8'),
      },
    },
  },
  
  // 主题配置
  themeConfig: {
    outline: {
      level: [2, 3],
      label: '文章目录',
    },
    lastUpdated: {
      text: '最后更新',
    },
    docFooter: {
      prev: '上一篇',
      next: '下一篇',
    },
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '返回顶部',
    darkModeSwitchLabel: '切换主题',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    // 导航栏
    nav: [
      { text: '个人作品展示', link: '/project.md' },
      { text: 'AI', link: '/AI/' },
      // {
      //   text: '线上作品',
      //   items: [
      //     { text: '个人博客', link: 'https://hongyingxin.github.io/' },
      //     { text: 'AI助手', link: 'https://my-ai-tool.hongyingxin.com/'},
      //     { text: '电影网站', link: 'https://my-nuxy-movie.vercel.app/'},
      //     { text: '翻译工具', link: 'https://translator.hongyingxin.com/'},
      //     { text: 'React后管', link: 'https://react-admin-inky.vercel.app'},
      //     { text: 'Jenkins', link: 'https://jenkins.hongyingxin.com/'}
      //   ]
      // },
      { text: '随笔', 
        items: [
          // { text: '组件库', link: '/components/index.md' },
          // { text: 'Git', link: '/git/index.md' },
          { text: '技术随笔', link: '/随笔/' },
          { text: '日常工作', link: '/日常工作/' },
          { text: '按时间', link: '/按时间/index.md' },
        ]
      },
      { text: '每日一面', 
        items: [
          { text: '首页', link: '/每日一面/' },
          { text: 'HTML', link: '/每日一面/HTML/' },
          { text: 'CSS', link: '/每日一面/CSS/' },
          { text: 'JavaScript', link: '/每日一面/JavaScript/' },
          { text: 'Vue', link: '/每日一面/Vue/' },
          { text: 'React', link: '/每日一面/React/' },
          { text: '网络', link: '/每日一面/网络/' },
          { text: '工程化', link: '/每日一面/工程化/' },
          { text: '性能优化', link: '/每日一面/性能优化/' },
          { text: 'TypeScript', link: '/每日一面/TypeScript/' },
          { text: '场景题', link: '/每日一面/场景题/' },
          { text: '简历', link: '/每日一面/简历/' },
          { text: '专项复习', link: '/专项复习/' },
          
        ]
      },
      { text: '学习笔记', 
        // link: '/学习笔记/index.md'
        items: [
          { text: '首页', link: '/学习笔记/' },
          { text: 'JavaScript', link: '/学习笔记/JavaScript/' },
          { text: 'React', link: '/学习笔记/React/' },
          { text: 'Vue', link: '/学习笔记/Vue/' },
          { text: 'TypeScript', link: '/学习笔记/TypeScript/' },
          { text: 'Electron', link: '/学习笔记/Electron/' },
          { text: 'Nuxt', link: '/学习笔记/Nuxt/' },
          { text: 'Nest', link: '/学习笔记/Nest/' },
          { text: '性能优化', link: '/学习笔记/性能优化/' },
          { text: '工程化', link: '/学习笔记/工程化/' },
          { text: '运维', link: '/学习笔记/运维/' },
          { text: '微前端', link: '/学习笔记/微前端/' },
          { text: '测试', link: '/学习笔记/测试/' },
        ]
      },
    ],
    // 社交链接
    socialLinks: [
      { icon: 'github', link: 'https://github.com/hongyingxin' }
    ],
    // 全局搜索 algolia
    // search: {
    //   provider: 'algolia',
    //   options: {
    //     appId: '',
    //     apiKey: '',
    //     indexName: '',
    //     placeholder: '请输入要搜索的内容...'
    //   }
    // }
  },
  // vite配置
  vite: {
    server: {
      port: 10086,
    },
    ssr: {
      noExternal: ['@sugarat/theme', 'vitepress-plugin-pagefind'],
    },
    // 配置静态资源处理
    assetsInclude: ['**/*.png', '**/*.jpg', '**/*.jpeg', '**/*.gif', '**/*.svg'],
    // 配置别名，让图片路径更简单
    resolve: {
      alias: {
        '@assets': '/public/assets'
      }
    }
  },
})
