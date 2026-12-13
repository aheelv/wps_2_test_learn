# -*- coding: utf-8 -*-
"""生成《实操训练》顶部知识点—题目映射图的前端数据。

数据源：
  · tools/syllabus_map.ITEMS  —— 2025 版官方大纲 28 条
  · tools/material/exercises.json —— 8 次课 72 道实操题
输出：assets/practice-map-data.js

用法：python tools/gen_practice_map.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import syllabus_map as sm  # noqa: E402

EX = json.loads((ROOT / 'tools/material/exercises.json').read_text(encoding='utf-8'))

MODULE = {
    '一、WPS 综合应用基础': dict(id='M1', code='一', label='综合应用基础', color='#2563eb'),
    '二、WPS 处理文字文档': dict(id='M2', code='二', label='WPS 文字', color='#0891b2'),
    '三、WPS 处理数据表格': dict(id='M3', code='三', label='WPS 表格', color='#059669'),
    '四、WPS 设计演示文稿': dict(id='M4', code='四', label='WPS 演示', color='#d97706'),
}

SHORT = [
    '界面与视图', '文件基本操作', 'PDF 处理', '在线办公（理论）',
    '文档基础编辑', '排版与样式', '文档表格', '图文与公式',
    '分节与内容引用', '审阅修订', '邮件合并', '多窗口与视图',
    '图文素材引用', '工作簿与打印', '单元格格式', '数据分析逻辑',
    '公式与函数', '图表', '透视表 / 透视图', '安全与协作',
    '多表联动', '数据素材引用', '幻灯片管理', '主题与母版',
    '对象与媒体', '动画与交互', '放映与输出', '演示素材引用',
]

LESSON = {
    1: dict(id='L1', label='文字 1', title='新建 · 格式 · 图文 · 保存'),
    2: dict(id='L2', label='文字 2', title='页眉页脚 · 表格 · 图形 · 公式'),
    3: dict(id='L3', label='文字 3', title='目录题注 · 审阅 · 邮件合并'),
    4: dict(id='L4', label='表格 1', title='工作簿 · 格式 · 引用 · 函数'),
    5: dict(id='L5', label='表格 2', title='查找引用 · 文本日期 · 统计'),
    6: dict(id='L6', label='表格 3', title='汇总 · 图表 · 透视 · 模拟分析'),
    7: dict(id='L7', label='演示 1', title='幻灯片 · 母版 · 图文 · 媒体'),
    8: dict(id='L8', label='演示 2', title='动画 · 放映 · 输出 · 综合'),
}


def main():
    modules = []
    for m in MODULE.values():
        modules.append(dict(m))

    lessons = []
    for ci, d in LESSON.items():
        lessons.append(dict(d, no=ci, mod=MODULE[
            '一、WPS 综合应用基础' if ci == 1 else
            '二、WPS 处理文字文档' if ci <= 3 else
            '三、WPS 处理数据表格' if ci <= 6 else
            '四、WPS 设计演示文稿']['id']))

    points = []
    counts = {}
    for idx, (mod, item, pat) in enumerate(sm.ITEMS):
        rx = re.compile(pat, re.I)
        matched = []
        for q in EX:
            text = ' '.join([q['title']] + q['reqs'] + q['steps'] + [q['score'] or ''])
            if rx.search(text):
                matched.append(dict(
                    no=q['no'], title=q['title'], lesson=q['ci'], seq=q['seq'],
                    page=q['page']))
        meta = MODULE[mod]
        counts[meta['code']] = counts.get(meta['code'], 0) + 1
        lessons_used = sorted({q['lesson'] for q in matched})
        points.append(dict(
            id='K%02d' % (idx + 1),
            code='%s·%d' % (meta['code'], counts[meta['code']]),
            module=meta['id'],
            short=SHORT[idx],
            full=item,
            theoryOnly=(len(matched) == 0),
            lessons=['L%d' % x for x in lessons_used],
            questions=matched,
        ))

    data = dict(
        meta=dict(
            totalPoints=len(points), totalQuestions=len(EX), totalLessons=len(lessons),
            source='NCRE 二级 WPS Office 高级应用与设计考试大纲（2025 年版）',
            note='在线办公概念属单选理论范围，不由离线实操步骤承载。'),
        modules=modules, lessons=lessons, points=points,
    )
    out = ROOT / 'assets/practice-map-data.js'
    out.write_text(
        '/* 由 tools/gen_practice_map.py 生成；请勿手工编辑。 */\n'
        'window.PRACTICE_MAP = ' + json.dumps(data, ensure_ascii=False, indent=1) + ';\n',
        encoding='utf-8')
    print('映射数据：%d 知识点 / %d 题 / %d 次课 → %s'
          % (len(points), len(EX), len(lessons), out.relative_to(ROOT)))


if __name__ == '__main__':
    main()
