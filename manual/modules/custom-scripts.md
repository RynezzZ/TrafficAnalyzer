# 3.12 自定义脚本

适用版本：TrafficAnalyzer v1.2.0 +

「自定义脚本」支持并行编写和管理 **Go 脚本**、**Python 脚本** 及可复用的 **Go 函数库**。保存后均可在解密工作台、可视化编排或右键快速调用中复用，也可以先在当前页面用单条测试数据直接调试。

- **Go 脚本**：内置解释器零依赖、启动极快，适合纯标准库数据转换与跨机器分享。
- **Python 脚本**：直接复用本机 Python 3 与三方库（如 `pycryptodome`、`cryptography`、`protobuf`、`gmssl` 等），支持内联函数、本地 `.py` 模块函数与本地命令行脚本三种形态，并在可视化编排中提供独立多参数节点。

---

## 一、Go 脚本与函数库

### 新建和调试 Go 脚本

1. 打开「自定义脚本」，在左上切换到「Go 脚本」→「+ 新建」。填写唯一的脚本名称，在代码区编写 `Process` 函数。可以引用支持的 Go 标准库，`package` 声明由应用补齐。
2. 在底部「调试」填写测试输入，选择「文本 (str)」「Hex (→ bytes)」或「Base64 (→ bytes)」，点击「运行」。右侧显示结果或错误。二进制结果可切换自动、Hex、Base64 或 UTF-8 预览。
3. 点「保存」，在保存窗口设置调用位置。编辑已有脚本时，可修改名称并使用「另存为新名称」保留原脚本。

入口函数的入参和首个返回值可独立使用 `string` 或 `[]byte`，第二个返回值为 `error`。选择签名时，先决定下一步需要文本还是字节。例如下面的脚本只去掉文本首尾空白，测试输入 `  hello  ` 时输出 `hello`。

```go
import "strings"

func Process(input string) (string, error) {
    return strings.TrimSpace(input), nil
}
```

预览格式只改变显示方式。需要传递二进制时，用 `[]byte` 表达真实输入或输出。返回文本应是有效 UTF-8。

![image-20261119160907975](./custom-scripts.assets/image-20261119160907975.png)

### 配置可覆盖的参数（Go）

在「脚本参数」点「+ 添加参数」。参数名填简短的标识名，例如 `prefix`，默认值填字符串。代码中直接使用 `$prefix$`，如 `return $prefix$ + input, nil`。应用会生成 Go 字符串，因此占位符外无需再加引号。

![image-20261119161621647](./custom-scripts.assets/image-20261119161621647.png)

参数默认值支持多行。点参数行的展开按钮即可编辑，收起不会改变换行。「插入」将占位符放到编辑器中记录的光标位置，「复制」把占位符放进剪贴板。工作台可以为某个步骤覆盖默认值，快速调用使用保存的默认值。

### 把公共逻辑保存为 Go 函数库

1. 在左上切换到「函数库」，点击「+ 新建」。填写 Go 标识符作为名称，例如 `textutils`。在代码区定义供其他脚本使用的函数，如 `Normalize`。导出的函数、类型和常量用大写字母开头。
2. 点击「保存」。可用「复制引用」取得导入路径。脚本中写 `import "custom/textutils"`，再调用 `textutils.Normalize(input)`。`custom/` 是固定前缀。
3. 在引用它的脚本中运行测试。函数库通过普通函数参数传值，作为脚本依赖使用。库的保存修改会在下次执行时生效。已有引用的库需要先解除引用才能删除。

![image-20261119161749669](./custom-scripts.assets/image-20261119161749669.png)

---

## 二、Python 脚本

### 解释器与通用参数规则

1. **全局与单脚本解释器**：在「配置」→「路径与工具」可设置全局「Python 3 解释器」（可指向 `python.exe`，也可填安装目录或虚拟环境 `.venv` 目录；留空时自动从系统 `PATH` / `py -3` 查找，并自动跳过 Windows 应用商店占位符）。底部状态栏会显示当前识别到的 `Python` 版本，点击可随时复测。若某个脚本依赖独立虚拟环境，可在该脚本顶部的「Python 解释器」输入框单独覆盖并点击「检测」。
2. **脚本参数与非明文编码**：
   - Python 脚本的参数名不可使用 `data`（`data` 保留给主输入）。
   - 每个参数可选择默认值编码：**文本 (str)**、**Hex (→ bytes)** 或 **Base64 (→ bytes)**。选后两者时，默认值或工作台手填覆写值会自动解码为原始 `bytes` 传入 Python；在可视化编排中通过连线传入时，直接无损保留上游节点的原始类型（`bytes / str / dict / list / int / float / bool / None`）。
3. **草稿调试、日志与停止**：点击底部「运行」可直接运行当前草稿（无需先保存），运行期间可点「停止」立即终止子进程树。`print()` 与 `stderr` 输出统一显示在可折叠日志面板中，不会污染返回值。

### 模式 1：内联函数（推荐日常解密）

适合把一段自包含的 Python 解密或解析逻辑直接保存在应用内，支持随分享包导出。

- **入口约定**：定义 `def process(data, params):`，`data` 为主输入，`params` 为参数字典；支持直接返回 `bytes / str / dict / list / int / float / bool / None`，返回值类型会无损传递到下游。

**示例：AES-CBC / ECB 解密（二进制 Key / IV 无损传入与返回）**

- **执行模式**：`内联函数`
- **脚本参数**：
  - `key`：格式选 `Hex (→ bytes)`，默认值 `000102030405060708090a0b0c0d0e0f`
  - `iv`：格式选 `Hex (→ bytes)`，默认值留空（留空走 ECB，填写走 CBC）
- **脚本代码**：

```python
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad

def process(data, params):
    # data 支持上游原始 bytes，或调试区 Hex/文本输入
    ciphertext = data if isinstance(data, bytes) else bytes.fromhex(str(data).strip())
    key = params["key"]  # 已按 Hex 自动解码为 bytes
    iv = params.get("iv") or b""

    if iv:
        cipher = AES.new(key, AES.MODE_CBC, iv)
        print(f"[DEBUG] AES-CBC 解密，密文长度: {len(ciphertext)}")
    else:
        cipher = AES.new(key, AES.MODE_ECB)
        print(f"[DEBUG] AES-ECB 解密，密文长度: {len(ciphertext)}")

    plain = unpad(cipher.decrypt(ciphertext), AES.block_size)
    # 直接返回 bytes（或 plain.decode("utf-8") 返回文本）
    return plain
```

- **调试验证**：在底部「输入 (data)」选择 `Hex (→ bytes)` 或 `文本 (str)` 粘贴密文，点击「运行」即可在右侧查看解密结果，并在日志栏查看 `print()` 调试信息。

![image-20261209104548524](./custom-scripts.assets/image-20261209104548524.png)

输入填入`69c4e0d86a7b0430d8cdb78070b4c55a`，预期输出`00112233445566778899aabbccddeeff`。

---

### 模式 2：本地文件（函数）

适合已有本地多文件 Python 项目、需要导入同目录辅助模块（如 `protobuf` 生成文件、私有工具库）或绑定独立 `.venv` 的场景，同时完全保留 `bytes` 多参无损收发，无需自己写命令行解析。与模式1具备相同的参数解析方式，需要指定入口函数以及使用`(data,params)`的方式接收配置的参数。

- **配置要点**：
  - **执行模式**：`本地文件（函数）`
  - **Python 解释器**：按需指向该项目对应的 `.venv\Scripts\python.exe`（留空则继承全局）
  - **脚本路径**：选择本机 `.py` 文件，例如 `D:\tools\my_proto\decoder.py`
  - **入口函数**：默认 `process`（可改为脚本内实际函数名，如 `decode_packet`）
  - **工作目录**：留空默认使用脚本所在目录；应用会自动把脚本所在目录加入 `sys.path`，同目录 `import` 可直接生效。

**示例：调用同目录自定义模块的本地函数脚本**

假设 `D:\tools\my_proto\` 下有 `crypto_helper.py` 和 `decoder.py`：

```python
# D:\tools\my_proto\decoder.py
import crypto_helper  # 同目录模块可直接导入

def decode_packet(data, params):
    key = params["key"]      # 参数配置为 Hex (→ bytes) 时直接是 bytes
    raw = data if isinstance(data, bytes) else data.encode("utf-8")
    decrypted = crypto_helper.xor_decrypt(raw, key)
    print(f"decrypted {len(decrypted)} bytes")
    return decrypted
```

在页面点击「复制模板代码」可直接按当前声明的参数生成带类型注释的函数框架。

---

### 模式 3：本地文件（命令行）

适合直接接入**现成第三方命令行工具**，当现有工具提供命令行传入参数时无需或略微改动原脚本代码即可使用，只需要按照需要调整上游数据的传入方式以及接收脚本返回值的方式即可：

![image-20261209123847246](./custom-scripts.assets/image-20261209123847246.png)

界面会在切换「输入传入方式」与「输出接收方式」时提供动态引导并自动管理必需参数。
#### 示例 A：标准输入 + 参数传密钥 → 标准输出原始字节（`stdin` → `stdout`）

- **配置**：
  - **脚本路径**：`D:\tools\testaes.py`
  - **脚本参数**：`aeskey`（`文本 (str)`，默认 `000102030405060708090a0b0c0d0e0f`）
  - **输入传入方式**：`stdin 输入`
  - **输出接收方式**：`stdout 原始字节 (bytes)`
  - **命令行参数列表**：`前缀: --key` ｜ `参数来源: 脚本参数` ｜ `绑定: aeskey` ｜ `格式: 明文 (UTF-8)`
- **对应脚本（`testaes.py`）**：

```python
import argparse, sys
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad

parser = argparse.ArgumentParser()
parser.add_argument("--key", required=True)
args = parser.parse_args()

raw_in = sys.stdin.buffer.read().strip()
ciphertext = bytes.fromhex(raw_in.decode("utf-8"))
key = bytes.fromhex(args.key)

# 调试日志写到 stderr，避免污染 stdout 原始字节
print(f"[DEBUG] AES-ECB 解密，密文长度: {len(ciphertext)}", file=sys.stderr)
plain = unpad(AES.new(key, AES.MODE_ECB).decrypt(ciphertext), AES.block_size)
sys.stdout.buffer.write(plain)
```

#### 示例 B：多份二进制数据通过临时文件传入 + 输出文件回读

当输入、输出是大体积内容或者原始二进制数据，推荐用「临时文件」传参 +「输出文件」回读，可以：

- **配置**：
  - **脚本路径**：`D:\tools\bin_decrypt.py`
  - 点击` 添加参数`添加**脚本参数**：`key`（`Hex (→ bytes)`，默认 `deadbeef`）
  - **输入传入方式**选择`通过命令行参数传入`
  - **输出接收方式**选择`读取输出文件 ({output_file})`
  - 点击`添加命令行参数`，**命令行参数列表**：
    1. `前缀: -i` ｜ `参数来源: 主输入 data` ｜ `格式: 临时文件 (原始字节)`
    2. `前缀: --key` ｜ `参数来源: 脚本参数 (key)` ｜ `格式: 转为 Hex 字符串`
    3. `前缀: -o` ｜ `参数来源: 输出文件路径`
    4. `前缀: --mode` ｜ `参数来源: 固定值` ｜ `值: fast`
- **对应脚本（`bin_decrypt.py`）**：

```python
import argparse

parser = argparse.ArgumentParser()
parser.add_argument("-i", "--input", required=True)
parser.add_argument("--key", required=True)
parser.add_argument("-o", "--output", required=True)
parser.add_argument("--mode", default="normal")
args = parser.parse_args()

with open(args.input, "rb") as f:
    data = f.read()
key = bytes.fromhex(args.key)
out = bytes(b ^ key[i % len(key)] for i, b in enumerate(data))

print(f"mode={args.mode}, processed {len(out)} bytes")  # 会收入调试日志，不影响输出文件
with open(args.output, "wb") as f:
    f.write(out)
```

> 提示：命令行模式下，若某个参数选择了「明文 (UTF-8)」但实际收到了含 `\x00` 或非 UTF-8 的原始二进制字节，应用会直接报错拦截并提示改选 `转为 Hex 字符串`、`转为 Base64 字符串` 或 `临时文件 (原始字节)`。

---

## 三、从其他模块调用与分享安全

- **解密工作台**：点击「＋」添加 **Go 脚本** 或 **Python 脚本**步骤（分别以 `GO` / `PY` 徽标区分）。主输入来自当前队列数据或上一步输出，其余参数可在步骤下方「GO 参数 / PY 参数」行覆写（Python 带编码的参数会标注 `HEX` / `BASE64`）。
- **可视化编排**：
  - 「自定义 Go 脚本」节点用于单输入 Go 脚本；
  - **「Python 脚本 (`PY`)」**独立节点会在选定脚本后，自动将主输入 `data` 和脚本声明的**全部参数**展开为独立可连线输入端口，支持把上游提取的密文、动态密钥、IV 等非明文二进制分别无损连入，未连线的参数回退到节点静态覆盖值或脚本默认值，结果从 `result` 端口输出。
- **右键快速调用**：在「调用设置」勾选「右键菜单」或「快速调用」后，选中文本即可直接触发（其余参数使用已保存默认值）。
- **导入与导出安全**：脚本和依赖可通过[流程库](./workflow-library.md)或编排画布导出。导入包含 Python 脚本的分享包时不会自动执行，并会弹出安全提醒；为防止泄露本机路径或执行外部路径，导出与导入会自动剥离解释器路径和工作目录，**本地文件模式（函数 / 命令行）还会剥离原 `.py` 路径并标记为「待重绑」**，需前往「自定义脚本」重新绑定本机 `.py` 文件保存后方可执行。
