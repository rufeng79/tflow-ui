/**
 * ace 扩展模块（语法模式 / 主题）。
 *
 * mode-xml、theme-github 是通过全局 ace 对象（window.ace）注册自己的，
 * 必须在 ace 核心加载之后执行，否则运行时报 `ace is not defined`。
 * 单独放一个文件是为了固定这个加载顺序，请勿调整 import 顺序。
 */
import 'ace-builds';
import 'ace-builds/src-noconflict/mode-xml';
import 'ace-builds/src-noconflict/theme-github';
