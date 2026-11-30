/**
 * 顶部栏「找功能」的共享状态：顶栏输入，首页按它过滤。
 * 放到独立模块，避免顶栏和首页互相传 props 绕一大圈。
 */
import { ref } from 'vue';

export const keyword = ref('');
