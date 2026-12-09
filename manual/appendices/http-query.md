# 附录：HTTP 专家筛选语法

在新建项目的「HTTP 流量分析」页切换到「专家」（所选模式会自动记住并在下次启动时沿用），输入表达式后点击「筛选」或按 Ctrl+Enter。运行期间同一按钮显示「停止」。切换模式、修改草稿和载入收藏后，列表继续显示上次应用的结果。输入框失焦时只显示一行，聚焦时按实际换行显示，最多三行，超出部分可滚动，并对字段、运算符、常量值、逻辑连接符与括号做语法分色高亮。输入字段前缀时会显示字段说明，完整条件之后还会提示逻辑连接符 `and` / `or`（条件起始位支持 `not`），Tab 接受首项补全；补全运算符时还会按字段类型自动填充模板并将光标置于输入位（如 `like "%%"`、`rlike r""`、`in ()`、`contains ""` / `hex""`），输入 `"`、`(`、`[` 时自动配对闭合符号，无候选时按 Tab 可跳出当前闭合符号。右侧拆分按钮的「收藏」可一键保存当前条件，点击其旁的下拉箭头打开合并面板，可在「我的收藏」与「历史检索」页签间切换搜索与载入。

## 组合条件

用 `and`、`or`、`not` 组合比较。比较先求值，然后依次是 `not`、`and`、`or`。括号可以改变组合顺序。

```text
ip.src in "10.0.0.0/8" and (http.status >= 400 or tx.type = noresp)
http.method = "POST" and not (http.uri.path like "/assets/%")
```

字段名和关键字可以用大小写。文本一般用双引号，枚举和 Header 名可直接写简单标识符。空表达式应用后显示全部事务。

## 字段速查

| 字段 | 用途 |
| --- | --- |
| `ip`、`ip.src`、`ip.dst` | 任意一端、源、目的 IP。支持 IPv4、IPv6 和 CIDR |
| `port.src`、`port.dst` | 源和目的端口 |
| `frame`、`stream`、`time`、`duration` | 帧号、流号、时间和已知耗时。多来源项目可配合 `source.id` 定位流 |
| `source.id`、`source.type`、`source.file` | 来源编号、类型和文件名 |
| `protocol`、`tx.type` | 支持 `HTTP`、`HTTPS`、`WS`，以及 `complete`、`noresp`、`orphan`、`ws` |
| `http.method`、`http.host`、`http.uri`、`http.uri.path` | 请求方法、主机、原始 URI 和路径 |
| `http.status`、`http.req.exists`、`http.resp.exists`、`http.is_static` | 响应状态码、请求及响应是否存在、路径是否属于常见静态资源 |
| `http.req.field`、`http.resp.field` | 请求头和响应头中的字段名 |
| `http.req.header`、`http.resp.header` | 全部请求头/响应头文本；支持 `["头名"]` 指定任意单个头（如 `http.req.header["x-real-ip"]`、`http.resp.header["set-cookie"]`） |
| `http.req.ua`、`http.req.cookie`、`http.req.referer`、`http.req.xff` | 常用请求头字段的值 |
| `http.req.content_type`、`http.resp.content_type` | 请求与响应的 Content-Type |
| `http.req.body`、`http.resp.body` | 按字符集解码后的正文文本 |
| `http.req.body.hex`、`http.resp.body.hex` | 正文的存储字节 |
| `http.req.body.size`、`http.resp.body.size` | 已存储的正文字节数 |
| `http.req.body.type`、`http.resp.body.type` | 根据正文起始字节推测的类型，可选 `gzip`、`zlib`、`jpeg`、`png`、`gif`、`pdf`、`zip`、`java_ser`、`java_class`、`pe`、`elf`、`json`、`xml_html`、`utf8`、`data` |
| `tags` | 当前生效的分析标签，例如 `threat:sqli`、`behavior:login`、`context:risky_ip` |

简写 `src.ip`、`dst.ip`、`src.port`、`dst.port`、`method`、`host`、`uri`、`uri.path`、`status`、`req.header` 和 `resp.header` 与对应字段等价。

## 运算符和值

| 运算符 | 含义 |
| --- | --- |
| `=`、`!=` | 相等、不相等。对于 Header 名、标签等集合字段，表示包含或排除指定成员 |
| `>`、`>=`、`<`、`<=` | 数字、时间、耗时或大小比较 |
| `contains`、`icontains` | 字面包含。后者忽略文本大小写。用 `contains` 搜索原始字节时，右侧填 `hex"…"` |
| `like` | 通配匹配。 `%` 匹配任意长度，`_` 匹配一个字符 |
| `rlike` | Go 正则匹配。例如 `http.uri rlike r"^/api/v[0-9]+/"` |
| `in`、`not in` | 匹配或排除集合项。例如 `http.status in (401, 403)` |
| `has` | 集合包含指定成员。例如 `tags has "threat:sqli"` |
| `is null`、`is not null` | 判断字段缺失或存在。对 `.body` 和 `.body.hex` 表示是否存在非空正文；普通无正文 `GET` 等需按 0 字节判断时可用 `.body = ""` 或 `.body.size = 0` |

时间可写为带时区的 ISO 8601 字符串，例如 `time >= "2026-11-28T08:00:00+08:00"`。耗时单位支持 `ms` 和 `s`。正文大小支持 `B`、`KB`、`MB`、`KiB` 和 `MiB`，默认单位为字节。

### Header 和正文示例

```text
http.req.field = token and http.req.ua icontains "client"
http.req.header contains "Bearer eyJ"
http.req.header["x-real-ip"] = "10.47.18.88" and http.resp.header["set-cookie"] icontains "session"
http.resp.body contains "欢迎" or http.req.body.hex contains hex"7b 22"
http.resp.body.size >= 2MiB
```

`http.req.field = token` 按名称查找 `Token` 请求头；`http.req.header` / `http.resp.header` 可直接搜索整块原始头部文本，也可写 `http.req.header["头名"]` 或 `http.resp.header["头名"]`（简写 `req.header` / `resp.header`）精准匹配任意自定义头的值。常用 Header 仍可直接使用固定快捷字段（如 `http.req.ua`、`http.req.xff`）。正文文本支持 UTF-8、GBK 和 GB18030。用 `hex"…"` 做逐字节检索时，可以用空格或冒号分隔字节。

## 空值与正文上限设置

缺少对应字段的事务不会命中普通比较条件。例如无响应的事务没有状态码，`http.status != 200` 不会包含它；如果也想一并查看无响应事务，可以写 `http.status != 200 or tx.type = noresp`。

查询栏右侧的齿轮可开启单条正文大小上限（MiB，默认不限制）以及「追加条件后立即筛选」（默认关闭）。在专家模式下，仍可通过表格单元格悬停菜单、列标题筛选图标以及详情面板每行 Header 末尾的「筛选 / 排除」按钮快速向表达式追加条件；未点「筛选」前，对同一列连续追加的同类条件会自动合并为 `in` / `not in`，点「筛选」生效后再追加则会作为新的 `and` 条件收窄结果。

表达式中顶层以 `and` 连接的 `time` 条件还会与列表上方的「流量时序分布」图表双向联动：编辑 `time` 条件时图表实时高亮对应时间窗口，而在图表中点击整列、框选范围、拖动底部时间轴或点 `×` 清除时，也会自动替换或移除顶层 `time` 子句，同时保留其余筛选条件。
