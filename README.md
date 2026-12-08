# Audio Kontinuum

NeurIPS 2027 研究计划页：把 Kontinuous Kontext（arXiv 2510.08532）的连续强度 / morphing 图像编辑迁到音频（singing/song、speech、环境声）。

站点是静态页面，给 GitHub Pages 用。计划正文在 `index.html`。进度和竞品不写死在页面里，各由一份 JSON 驱动。

## 本地预览

在仓库根目录执行：

```bash
python3 -m http.server 8000
```

打开 <http://127.0.0.1:8000/>。页面用 `fetch` 读取 JSON，需要经本地 HTTP 服务打开。直接双击 `index.html` 时，浏览器会拦截对本地文件的请求，清单和竞品加载不出来。

## 更新计划清单

只改 [`data/plan.json`](data/plan.json)：

- `lastUpdated`：`YYYY-MM-DD`。页眉「最后更新 / Last updated」取这个日期和竞品文件日期中较新的一天。
- 每个步骤的 `status` 只能是 `todo`、`doing` 或 `done`。
- 不要在这里写入规划原文没有的实验结果。

改完提交并推到 `main`，刷新 Pages 即可。

## 更新竞品

只改 [`data/competitors.json`](data/competitors.json)。文件是一个对象：`lastUpdated`（`YYYY-MM-DD`）和 `competitors` 数组。当前数组是 2026-12-08 的扫描，共 52 条。每条字段：

| 字段 | 含义 |
| --- | --- |
| `name` | 名称 |
| `link` | 链接 |
| `org` | 机构 |
| `date` | 时间 |
| `domain` | 域 |
| `summary` | 做法 |
| `code` | 代码或权重情况 |
| `overlap` | `高` / `中` / `低`（页面也认 `high` / `medium` / `low`） |
| `differentiation` | 和本计划的差别 |

页面上的结论、矩阵、空白、定位、必比基线和修正写在 `index.html` 的竞品一节，来自同一次扫描。改条目只改 JSON；不要在 JSON 里补扫描文件没有的论文或数字。清单可按重叠和域筛选，表头可按重叠、名称、域排序。

## 启用 GitHub Pages

仓库 **Settings → Pages → Build and deployment**：

1. **Source** 选 **Deploy from a branch**。
2. **Branch** 选 `main`，文件夹选 **`/ (root)`**。
3. 保存。

站点地址是 <https://hanyu-meng.github.io/Audio_Kontinuum/>。

仓库若是私有的，需要当前 GitHub 计划允许私有仓库使用 Pages，地址相同。根目录的 `.nojekyll` 用来关掉 Jekyll，让 `data/` 里的 JSON 按原文件发布。
