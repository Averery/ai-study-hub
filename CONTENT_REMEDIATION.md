# 知识正文质量整改记录

## 根因与修改范围

- 原 v2 生成方式将 `一句话概括` 等少量字段重复塞入“通俗理解、原理、流程、专业回答”，导致栏目齐全但教学内容不足。旧长文仍在资料区，新知识页并未真正吸收其原理说明。
- `app/content_graph.py` 曾把整段“题目与回答”当成首题答案；现在只取首个具体问题下的答案，后续具体问题作为追问，通用模板追问不再进入题库派生结果。
- 六篇样板已由人工编写和技术核对：`py-containers`、`mysql-btree`、`dl-optimization`、`llm-attention`、`rag-overview`、`agent-tools`。保留原知识 ID、题目 ID 和学习进度。
- 修正 `dl-optimization → py-ref`、`mysql-architecture → net-tcp` 两条缺乏必要性依据的前置关系。

## 样板前后对比

| 检查项 | 修改前 `dl-optimization` | 修改后 |
| --- | --- | --- |
| 概念 | “前向计算预测与损失，反向传播用链式法则累积梯度”在栏目中反复出现 | 分别定义参数、预测、损失、导数、梯度、计算图、反向传播和优化器 |
| 计算 | 无公式和算例 | 以 `x=2,y=5,w=1,b=0` 算出 MSE=9、梯度 `-12/-6` 和一次 SGD 更新 |
| 代码 | 仅有标量梯度函数，无训练流程 | PyTorch 2.x 完整 `zero_grad → forward → loss → backward → step` 循环及逐步说明 |
| 面试题 | “为什么清空旧梯度”却用通用训练摘要回答 | 直接解释 `.grad` 默认累加、清零作用与有意梯度累积的例外 |
| 关联 | 机械前置 Python 深浅拷贝 | 章节内补足导数与张量起点，后续指向自动求导和泛化 |

## 自动检查与人工审查

扫描 233 个统一知识页；6 篇样板通过专用概念清单、无模板问句、重复句及正文结构检查。剩余 227 篇**尚未人工逐篇重写或技术审查**。以下指标仅供定位，不等同技术正确性判定；一页可能同时命中多类：

- 正文重复句：32 篇。
- 缺少可执行代码、SQL 或原理图：25 篇。
- 通用模板问题或语句：70 篇。
- 正文较短，需人工核对是否覆盖必要概念：181 篇。

六篇人工复核重点：Python 3.9 容器操作及复杂度边界；MySQL 8.4 聚簇/二级索引结构；PyTorch 2.x 梯度累加和损失输入；Attention 形状、因果掩码与缩放；RAG 权限过滤必须先于上下文；Agent 工具执行由应用而非模型负责。参考文档链接已置于各章节。

## 未完成内容清单

下面按一级领域列出全部尚未完成人工教学审查的稳定 ID。括号为自动检测信号数量；0 只表示未命中当前规则，**不表示正文合格**。后续应先逐专题列基础/核心/进阶大纲，再依正文、代码、面试题、摘要顺序重写。

### Python 语言与工程原理（9 篇待审）

`py-ref`(0)、`py-oop`(1)、`py-decorator`(0)、`py-types`(0)、`py-async`(0)、`py-errors`(3)、`py-import`(3)、`py-memory`(2)、`py-descriptor`(2)。

### 数据结构与算法（102 篇待审）

`algo-complexity`(2)、`algo-structures`(2)、`lc-1`(1)、`lc-49`(1)、`lc-128`(1)、`lc-283`(1)、`lc-11`(1)、`lc-15`(1)、`lc-42`(1)、`lc-3`(1)、`lc-438`(1)、`lc-560`(1)、`lc-239`(1)、`lc-76`(1)、`lc-53`(1)、`lc-56`(1)、`lc-189`(1)、`lc-238`(1)、`lc-41`(1)、`lc-73`(1)、`lc-54`(1)、`lc-48`(1)、`lc-240`(1)、`lc-160`(1)、`lc-206`(1)、`lc-234`(1)、`lc-141`(1)、`lc-142`(1)、`lc-21`(1)、`lc-2`(1)、`lc-19`(1)、`lc-24`(1)、`lc-25`(1)、`lc-138`(1)、`lc-148`(1)、`lc-23`(1)、`lc-146`(0)、`lc-94`(1)、`lc-104`(1)、`lc-226`(1)、`lc-101`(1)、`lc-543`(1)、`lc-102`(1)、`lc-108`(1)、`lc-98`(1)、`lc-230`(1)、`lc-199`(1)、`lc-114`(1)、`lc-105`(1)、`lc-437`(1)、`lc-236`(1)、`lc-124`(1)、`lc-200`(1)、`lc-994`(1)、`lc-207`(1)、`lc-208`(1)、`lc-46`(1)、`lc-78`(1)、`lc-17`(1)、`lc-39`(1)、`lc-22`(1)、`lc-79`(1)、`lc-131`(1)、`lc-51`(1)、`lc-35`(1)、`lc-74`(1)、`lc-34`(1)、`lc-33`(1)、`lc-153`(1)、`lc-4`(1)、`lc-20`(1)、`lc-155`(1)、`lc-394`(1)、`lc-739`(1)、`lc-84`(1)、`lc-215`(1)、`lc-347`(1)、`lc-295`(1)、`lc-121`(1)、`lc-55`(1)、`lc-45`(1)、`lc-763`(1)、`lc-70`(1)、`lc-118`(1)、`lc-198`(1)、`lc-279`(1)、`lc-322`(1)、`lc-139`(1)、`lc-300`(1)、`lc-152`(1)、`lc-416`(1)、`lc-32`(1)、`lc-62`(1)、`lc-64`(1)、`lc-5`(1)、`lc-1143`(1)、`lc-72`(1)、`lc-136`(1)、`lc-169`(1)、`lc-75`(1)、`lc-31`(1)、`lc-287`(1)。

### 计算机网络（9 篇待审）

`net-tcp`(0)、`net-tls`(0)、`net-dns`(3)、`net-http`(4)、`net-stream`(2)、`net-transport`(3)、`net-h2h3`(4)、`net-cdn`(2)、`net-webrtc`(1)。

### 操作系统（9 篇待审）

`os-process`(0)、`os-memory`(3)、`os-io`(3)、`os-deadlock`(3)、`os-schedule`(4)、`os-files`(4)、`os-syscall`(2)、`os-paging`(2)、`os-disk`(2)。

### MySQL 数据库（21 篇待审）

`mysql-architecture`(0)、`mysql-covering`(0)、`mysql-composite`(0)、`mysql-acid`(0)、`mysql-mvcc`(0)、`mysql-engines`(3)、`mysql-readview`(3)、`mysql-locks`(2)、`mysql-redo`(3)、`mysql-undo`(2)、`mysql-binlog`(2)、`mysql-plan`(3)、`mysql-sql`(3)、`mysql-replication`(3)、`mysql-schema`(2)、`mysql-clustered`(2)、`mysql-secondary`(2)、`mysql-icp`(2)、`mysql-isolation`(3)、`mysql-commit`(2)、`mysql-types`(2)。

### Redis 与缓存（8 篇待审）

`redis-types`(0)、`redis-persistence`(1)、`redis-failure`(0)、`redis-lock`(0)、`redis-eviction`(3)、`redis-consistency`(2)、`redis-cluster`(3)、`redis-limiter`(4)。

### FastAPI 与 Python 后端（6 篇待审）

`backend-stream`(0)、`backend-di`(2)、`backend-auth`(3)、`backend-db`(2)、`backend-contract`(2)、`backend-test`(2)。

### 深度学习与 Transformer（8 篇待审）

`llm-token`(0)、`dl-generalization`(2)、`dl-transformer`(3)、`dl-pytorch`(3)、`llm-attention-variants`(2)、`llm-moe`(2)、`llm-scaling`(2)、`llm-reasoning`(2)。

### 模型 API 与上下文工程（6 篇待审）

`api-sampling`(0)、`api-prompt`(0)、`api-structured`(0)、`api-client`(3)、`api-context`(3)、`api-tools-schema`(2)。

### RAG 全链路（7 篇待审）

`rag-pipeline`(0)、`rag-chunk`(0)、`rag-rewrite`(0)、`rag-grounding`(0)、`rag-update`(0)、`rag-text2sql`(3)、`rag-graph`(3)。

### Agent 决策与执行（7 篇待审）

`agent-overview`(0)、`agent-react`(0)、`agent-memory`(0)、`agent-multi`(0)、`agent-planning`(2)、`agent-recovery`(2)、`agent-research`(1)。

### 框架与互操作协议（7 篇待审）

`fw-langgraph`(0)、`fw-checkpoint`(0)、`fw-mcp`(0)、`fw-langchain`(3)、`fw-llamaindex`(2)、`fw-a2a`(3)、`fw-skills`(3)。

### 检索算法与向量存储（7 篇待审）

`search-hybrid`(0)、`search-rerank`(0)、`search-metrics`(2)、`search-hnsw`(2)、`search-ivf`(2)、`search-engine`(3)、`search-acl`(3)。

### 训练、量化与模型部署（6 篇待审）

`inference-kv`(0)、`inference-vllm`(1)、`train-finetune`(0)、`train-quant`(3)、`train-data`(2)、`train-deploy`(2)。

### 开发运维与系统设计（9 篇待审）

`sys-docker`(1)、`sys-linux`(1)、`sys-queue`(0)、`sys-integration`(0)、`sys-git`(4)、`sys-distributed`(2)、`sys-mq`(2)、`sys-design`(2)、`sys-kafka`(2)。

### AI 应用质量、安全与成本（6 篇待审）

`quality-rag-eval`(0)、`quality-agent`(0)、`quality-eval`(2)、`quality-observe`(2)、`quality-cost`(2)、`quality-security`(3)。

## 验收边界

本轮完成的是问题定位、生成逻辑修复、六篇教材样板和全库问题定位。其余 227 篇仍不能宣称具备系统教学能力；尤其数学推导、代码运行语义、框架适用版本、题目与答案对应关系需逐篇人工复核。静态构建会完整读取 Markdown，未发现构建器截断正文。
