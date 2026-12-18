# 岗位能力与知识覆盖矩阵

更新时间：2026-12-11。唯一主归属按“语言、算法、基础设施、模型、应用、框架、质量”的职责划分；交叉内容通过 related_ids 关联，避免重复计算能力。

## 统计口径

- 原有可定位材料：本轮备份中已有相应任务、Hot100 记录或同题正文证据。不把目录不存在判为知识缺失。
- 新结构覆盖：稳定 ID 对应真实 Markdown、参考答案、有效依赖与代码，并通过 check_knowledge.py。它是内容与关联的结构覆盖，不是学习者掌握率，也不是自动语义正确率。
- 旧材料不能定位时记“需进一步比对”，不凭未命中断言原文没有该知识。
- 优先级按岗位基础与工程依赖选择；P0 必学、P1 进阶、P2 拓展。算法题另计，不用题目数量伪装不同领域的深度。

## 一级领域对照

| 一级领域 | 独立知识点 | 原有可定位材料（下界） | 新结构覆盖 | P0 / P1 / P2 | 能力验收 |
| --- | ---: | ---: | ---: | --- | --- |
| Python 语言与工程原理 | 10 | 5/10（50.0%） | 10/10 | 4 / 5 / 1 | 能解释对象、异常与并发，编写可维护接口与资源管理代码 |
| 数据结构与算法 | 102 | 100/102（98.0%） | 102/102 | 38 / 64 / 0 | 用约束推导方法、说明正确性与复杂度、独立实现并检查边界 |
| 计算机网络 | 9 | 2/9（22.2%） | 9/9 | 4 / 3 / 2 | 解释寻址到响应链路，排查超时、重传与流式缓冲 |
| 操作系统 | 9 | 1/9（11.1%） | 9/9 | 4 / 4 / 1 | 理解隔离、调度、内存和 I/O，依据证据定位资源问题 |
| MySQL 数据库 | 22 | 5/22（22.7%） | 22/22 | 14 / 8 / 0 | 设计约束与索引，解释事务与恢复，分析慢 SQL 和复制一致性 |
| Redis 与缓存 | 8 | 4/8（50.0%） | 8/8 | 5 / 3 / 0 | 设计缓存生命周期、回源与一致性，解释锁租约和复制边界 |
| FastAPI 与 Python 后端 | 6 | 1/6（16.7%） | 6/6 | 5 / 1 / 0 | 实现认证、事务边界、流式接口、错误契约和测试 |
| 深度学习与 Transformer | 10 | 2/10（20.0%） | 10/10 | 5 / 2 / 3 | 理解训练、表示和 Transformer，能区分计算与存储代价 |
| 模型 API 与上下文工程 | 6 | 3/6（50.0%） | 6/6 | 4 / 2 / 0 | 封装模型契约、限制预算、处理结构失败与上下文 |
| RAG 全链路 | 8 | 6/8（75.0%） | 8/8 | 4 / 3 / 1 | 从摄入、版本到引用与评估完成可排障的问答链路 |
| Agent 决策与执行 | 8 | 5/8（62.5%） | 8/8 | 4 / 3 / 1 | 设计有限预算的工具闭环，控制副作用、记忆和协作 |
| 框架与互操作协议 | 7 | 3/7（42.9%） | 7/7 | 0 / 6 / 1 | 在理解基础后选框架，按版本设计协议适配与恢复 |
| 检索算法与向量存储 | 7 | 2/7（28.6%） | 7/7 | 3 / 3 / 1 | 选择表示和索引，评估召回/延迟并实施权限过滤 |
| 训练、量化与模型部署 | 6 | 3/6（50.0%） | 6/6 | 3 / 3 / 0 | 区分训练目标与适配手段，测量量化与服务容量 |
| 开发运维与系统设计 | 9 | 4/9（44.4%） | 9/9 | 5 / 4 / 0 | 维护版本、容器、队列、幂等与交付恢复流程 |
| AI 应用质量、安全与成本 | 6 | 2/6（33.3%） | 6/6 | 4 / 2 / 0 | 用独立样本、安全边界和观测证据优化质量、成本与性能 |

## 逐项三级目录与证据

### 01 Python 语言与工程原理

主归属边界：对象与容器、语言协议、资源与模块、并发与类型。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 对象与容器 | `py-ref` | 变量引用、可变对象与深浅拷贝 | P0 | 无 | data/plan21.json: d01-1（已有任务正文） | `knowledge_base/K01-Python 语言与工程原理/py-ref.md` |
| 语言协议 | `py-oop` | 面向对象 OOP、抽象基类 ABC 与高频魔术方法 | P1 | py-ref | data/plan21.json: d03-1（已有任务正文） | `knowledge_base/K01-Python 语言与工程原理/py-oop.md` |
| 语言协议 | `py-decorator` | 装饰器（@wraps）与生成器（yield 流式处理） | P1 | py-ref | data/plan21.json: d05-1（已有任务正文）；knowledge_base/04-大模型基础/语雀整理/核心记忆总结.md:336 | `knowledge_base/K01-Python 语言与工程原理/py-decorator.md` |
| 并发与类型 | `py-types` | 类型注解、Pydantic 数据校验与 logging 日志规范 | P1 | py-errors | data/plan21.json: d07-2（已有任务正文） | `knowledge_base/K01-Python 语言与工程原理/py-types.md` |
| 并发与类型 | `py-async` | GIL 锁、多线程、多进程与 asyncio 异步协程选型 | P0 | py-errors, os-process | data/plan21.json: d08-1（已有任务正文） | `knowledge_base/K01-Python 语言与工程原理/py-async.md` |
| 对象与容器 | `py-containers` | 字典、集合与哈希契约 | P0 | py-ref | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K01-Python 语言与工程原理/py-containers.md` |
| 资源与模块 | `py-errors` | 异常传播与上下文管理 | P0 | py-ref | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K01-Python 语言与工程原理/py-errors.md` |
| 资源与模块 | `py-import` | 包、模块导入与循环依赖 | P1 | py-ref | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K01-Python 语言与工程原理/py-import.md` |
| 对象与容器 | `py-memory` | 引用计数、循环引用与 GC | P1 | py-ref | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K01-Python 语言与工程原理/py-memory.md` |
| 语言协议 | `py-descriptor` | 属性查找与描述符协议 | P2 | py-ref | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K01-Python 语言与工程原理/py-descriptor.md` |
### 02 数据结构与算法

主归属边界：复杂度、数组与哈希、树图与搜索、动态规划。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 复杂度与结构 | `algo-complexity` | 时间空间复杂度与摊还分析 | P0 | py-containers | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K02-数据结构与算法/algo-complexity.md` |
| 复杂度与结构 | `algo-structures` | 数组、链表、栈队列、堆与哈希 | P0 | algo-complexity | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K02-数据结构与算法/algo-structures.md` |
| 哈希表 | `lc-1` | 两数之和 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=1（已有题意、思路与代码）；data/plan21.json: d02-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-1.md` |
| 哈希表 | `lc-49` | 字母异位词分组 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=49（已有题意、思路与代码）；data/plan21.json: d03-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-49.md` |
| 哈希表 | `lc-128` | 最长连续序列 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=128（已有题意、思路与代码）；data/plan21.json: d04-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-128.md` |
| 双指针 | `lc-283` | 移动零 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=283（已有题意、思路与代码）；data/plan21.json: d05-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-283.md` |
| 双指针 | `lc-11` | 盛最多水的容器 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=11（已有题意、思路与代码）；data/plan21.json: d05-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-11.md` |
| 双指针 | `lc-15` | 三数之和 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=15（已有题意、思路与代码）；data/plan21.json: d06-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-15.md` |
| 双指针 | `lc-42` | 接雨水 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=42（已有题意、思路与代码）；data/plan21.json: d07-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-42.md` |
| 滑动窗口 | `lc-3` | 无重复字符的最长子串 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=3（已有题意、思路与代码）；data/plan21.json: d06-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-3.md` |
| 滑动窗口 | `lc-438` | 找到字符串中所有字母异位词 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=438（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-438.md` |
| 子串 | `lc-560` | 和为 K 的子数组 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=560（已有题意、思路与代码）；data/plan21.json: d07-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-560.md` |
| 子串 | `lc-239` | 滑动窗口最大值 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=239（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-239.md` |
| 子串 | `lc-76` | 最小覆盖子串 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=76（已有题意、思路与代码）；knowledge_base/02-LeetCode算法/01-LeetCode-Hot100分专题攻略与万能模板.md:67 | `knowledge_base/K02-数据结构与算法/lc-76.md` |
| 普通数组 | `lc-53` | 最大子数组和 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=53（已有题意、思路与代码）；data/plan21.json: d08-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-53.md` |
| 普通数组 | `lc-56` | 合并区间 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=56（已有题意、思路与代码）；data/plan21.json: d09-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-56.md` |
| 普通数组 | `lc-189` | 轮转数组 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=189（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-189.md` |
| 普通数组 | `lc-238` | 除自身以外数组的乘积 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=238（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-238.md` |
| 普通数组 | `lc-41` | 缺失的第一个正数 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=41（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-41.md` |
| 矩阵 | `lc-73` | 矩阵置零 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=73（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-73.md` |
| 矩阵 | `lc-54` | 螺旋矩阵 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=54（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-54.md` |
| 矩阵 | `lc-48` | 旋转图像 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=48（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-48.md` |
| 矩阵 | `lc-240` | 搜索二维矩阵 II | P1 | algo-structures | data/leetcode_hot100.json: lc_id=240（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-240.md` |
| 链表 | `lc-160` | 相交链表 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=160（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-160.md` |
| 链表 | `lc-206` | 反转链表 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=206（已有题意、思路与代码）；data/plan21.json: d10-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-206.md` |
| 链表 | `lc-234` | 回文链表 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=234（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-234.md` |
| 链表 | `lc-141` | 环形链表 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=141（已有题意、思路与代码）；knowledge_base/02-LeetCode算法/01-LeetCode-Hot100分专题攻略与万能模板.md:68 | `knowledge_base/K02-数据结构与算法/lc-141.md` |
| 链表 | `lc-142` | 环形链表 II | P0 | algo-structures | data/leetcode_hot100.json: lc_id=142（已有题意、思路与代码）；data/plan21.json: d11-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-142.md` |
| 链表 | `lc-21` | 合并两个有序链表 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=21（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-21.md` |
| 链表 | `lc-2` | 两数相加 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=2（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-2.md` |
| 链表 | `lc-19` | 删除链表的倒数第 N 个结点 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=19（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-19.md` |
| 链表 | `lc-24` | 两两交换链表中的节点 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=24（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-24.md` |
| 链表 | `lc-25` | K 个一组翻转链表 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=25（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-25.md` |
| 链表 | `lc-138` | 随机链表的复制 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=138（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-138.md` |
| 链表 | `lc-148` | 排序链表 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=148（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-148.md` |
| 链表 | `lc-23` | 合并 K 个升序链表 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=23（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-23.md` |
| 链表 | `lc-146` | LRU 缓存 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=146（已有题意、思路与代码）；data/plan21.json: d11-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-146.md` |
| 二叉树 | `lc-94` | 二叉树的中序遍历 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=94（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-94.md` |
| 二叉树 | `lc-104` | 二叉树的最大深度 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=104（已有题意、思路与代码）；data/plan21.json: d13-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-104.md` |
| 二叉树 | `lc-226` | 翻转二叉树 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=226（已有题意、思路与代码）；knowledge_base/02-LeetCode算法/01-LeetCode-Hot100分专题攻略与万能模板.md:244 | `knowledge_base/K02-数据结构与算法/lc-226.md` |
| 二叉树 | `lc-101` | 对称二叉树 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=101（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-101.md` |
| 二叉树 | `lc-543` | 二叉树的直径 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=543（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-543.md` |
| 二叉树 | `lc-102` | 二叉树的层序遍历 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=102（已有题意、思路与代码）；data/plan21.json: d12-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-102.md` |
| 二叉树 | `lc-108` | 将有序数组转换为二叉搜索树 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=108（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-108.md` |
| 二叉树 | `lc-98` | 验证二叉搜索树 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=98（已有题意、思路与代码）；data/plan21.json: d12-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-98.md` |
| 二叉树 | `lc-230` | 二叉搜索树中第 K 小的元素 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=230（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-230.md` |
| 二叉树 | `lc-199` | 二叉树的右视图 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=199（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-199.md` |
| 二叉树 | `lc-114` | 二叉树展开为链表 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=114（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-114.md` |
| 二叉树 | `lc-105` | 从前序与中序遍历序列构造二叉树 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=105（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-105.md` |
| 二叉树 | `lc-437` | 路径总和 III | P1 | algo-structures | data/leetcode_hot100.json: lc_id=437（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-437.md` |
| 二叉树 | `lc-236` | 二叉树的最近公共祖先 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=236（已有题意、思路与代码）；data/plan21.json: d13-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-236.md` |
| 二叉树 | `lc-124` | 二叉树中的最大路径和 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=124（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-124.md` |
| 图论 | `lc-200` | 岛屿数量 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=200（已有题意、思路与代码）；data/plan21.json: d18-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-200.md` |
| 图论 | `lc-994` | 腐烂的橘子 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=994（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-994.md` |
| 图论 | `lc-207` | 课程表 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=207（已有题意、思路与代码）；data/plan21.json: d18-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-207.md` |
| 图论 | `lc-208` | 实现 Trie (前缀树) | P1 | algo-structures | data/leetcode_hot100.json: lc_id=208（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-208.md` |
| 回溯 | `lc-46` | 全排列 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=46（已有题意、思路与代码）；data/plan21.json: d17-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-46.md` |
| 回溯 | `lc-78` | 子集 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=78（已有题意、思路与代码）；data/plan21.json: d17-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-78.md` |
| 回溯 | `lc-17` | 电话号码的字母组合 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=17（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-17.md` |
| 回溯 | `lc-39` | 组合总和 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=39（已有题意、思路与代码）；data/plan21.json: d21-2（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-39.md` |
| 回溯 | `lc-22` | 括号生成 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=22（已有题意、思路与代码）；knowledge_base/02-LeetCode算法/01-LeetCode-Hot100分专题攻略与万能模板.md:71 | `knowledge_base/K02-数据结构与算法/lc-22.md` |
| 回溯 | `lc-79` | 单词搜索 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=79（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-79.md` |
| 回溯 | `lc-131` | 分割回文串 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=131（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-131.md` |
| 回溯 | `lc-51` | N 皇后 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=51（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-51.md` |
| 二分查找 | `lc-35` | 搜索插入位置 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=35（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-35.md` |
| 二分查找 | `lc-74` | 搜索二维矩阵 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=74（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-74.md` |
| 二分查找 | `lc-34` | 在排序数组中查找元素的第一个和最后一个位置 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=34（已有题意、思路与代码）；data/plan21.json: d14-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-34.md` |
| 二分查找 | `lc-33` | 搜索旋转排序数组 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=33（已有题意、思路与代码）；data/plan21.json: d14-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-33.md` |
| 二分查找 | `lc-153` | 寻找旋转排序数组中的最小值 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=153（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-153.md` |
| 二分查找 | `lc-4` | 寻找两个正序数组的中位数 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=4（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-4.md` |
| 栈 | `lc-20` | 有效的括号 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=20（已有题意、思路与代码）；data/plan21.json: d16-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-20.md` |
| 栈 | `lc-155` | 最小栈 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=155（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-155.md` |
| 栈 | `lc-394` | 字符串解码 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=394（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-394.md` |
| 栈 | `lc-739` | 每日温度 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=739（已有题意、思路与代码）；data/plan21.json: d15-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-739.md` |
| 栈 | `lc-84` | 柱状图中最大的矩形 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=84（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-84.md` |
| 堆 | `lc-215` | 数组中的第K个最大元素 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=215（已有题意、思路与代码）；data/plan21.json: d16-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-215.md` |
| 堆 | `lc-347` | 前 K 个高频元素 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=347（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-347.md` |
| 堆 | `lc-295` | 数据流的中位数 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=295（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-295.md` |
| 贪心算法 | `lc-121` | 买卖股票的最佳时机 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=121（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-121.md` |
| 贪心算法 | `lc-55` | 跳跃游戏 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=55（已有题意、思路与代码）；data/plan21.json: d21-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-55.md` |
| 贪心算法 | `lc-45` | 跳跃游戏 II | P1 | algo-structures | data/leetcode_hot100.json: lc_id=45（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-45.md` |
| 贪心算法 | `lc-763` | 划分字母区间 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=763（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-763.md` |
| 动态规划 | `lc-70` | 爬楼梯 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=70（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-70.md` |
| 动态规划 | `lc-118` | 杨辉三角 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=118（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-118.md` |
| 动态规划 | `lc-198` | 打家劫舍 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=198（已有题意、思路与代码）；data/plan21.json: d19-2（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-198.md` |
| 动态规划 | `lc-279` | 完全平方数 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=279（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-279.md` |
| 动态规划 | `lc-322` | 零钱兑换 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=322（已有题意、思路与代码）；data/plan21.json: d19-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-322.md` |
| 动态规划 | `lc-139` | 单词拆分 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=139（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-139.md` |
| 动态规划 | `lc-300` | 最长递增子序列 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=300（已有题意、思路与代码）；data/plan21.json: d19-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-300.md` |
| 动态规划 | `lc-152` | 乘积最大子数组 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=152（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-152.md` |
| 动态规划 | `lc-416` | 分割等和子集 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=416（已有题意、思路与代码）；data/plan21.json: d20-2（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-416.md` |
| 动态规划 | `lc-32` | 最长有效括号 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=32（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-32.md` |
| 多维动态规划 | `lc-62` | 不同路径 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=62（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-62.md` |
| 多维动态规划 | `lc-64` | 最小路径和 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=64（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-64.md` |
| 多维动态规划 | `lc-5` | 最长回文子串 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=5（已有题意、思路与代码）；data/plan21.json: d20-3（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-5.md` |
| 多维动态规划 | `lc-1143` | 最长公共子序列 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=1143（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-1143.md` |
| 多维动态规划 | `lc-72` | 编辑距离 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=72（已有题意、思路与代码）；data/plan21.json: d20-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-72.md` |
| 技巧 | `lc-136` | 只出现一次的数字 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=136（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-136.md` |
| 技巧 | `lc-169` | 多数元素 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=169（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-169.md` |
| 技巧 | `lc-75` | 颜色分类 | P0 | algo-structures | data/leetcode_hot100.json: lc_id=75（已有题意、思路与代码）；data/plan21.json: d21-4（已有任务正文） | `knowledge_base/K02-数据结构与算法/lc-75.md` |
| 技巧 | `lc-31` | 下一个排列 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=31（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-31.md` |
| 技巧 | `lc-287` | 寻找重复数 | P1 | algo-structures | data/leetcode_hot100.json: lc_id=287（已有题意、思路与代码） | `knowledge_base/K02-数据结构与算法/lc-287.md` |
### 03 计算机网络

主归属边界：寻址与连接、可靠传输、应用层协议。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 可靠传输 | `net-tcp` | TCP 三次握手、四次挥手、TIME_WAIT 与连接池 | P0 | net-dns | data/plan21.json: d15-2（已有任务正文） | `knowledge_base/K03-计算机网络/net-tcp.md` |
| 应用层协议 | `net-tls` | HTTP 与 HTTPS 的区别、TLS 握手与常见状态码 | P0 | net-http | data/plan21.json: d20-1（已有任务正文） | `knowledge_base/K03-计算机网络/net-tls.md` |
| 寻址与连接 | `net-dns` | DNS 解析、TTL 与负缓存 | P0 | 无 | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K03-计算机网络/net-dns.md` |
| 应用层协议 | `net-http` | HTTP 语义、幂等与缓存 | P0 | net-tcp | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K03-计算机网络/net-http.md` |
| 应用层协议 | `net-stream` | SSE、WebSocket 与代理缓冲 | P1 | net-http | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K03-计算机网络/net-stream.md` |
| 可靠传输 | `net-transport` | TCP 重传、流量控制与拥塞控制 | P1 | net-dns | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K03-计算机网络/net-transport.md` |
| 应用层协议 | `net-h2h3` | HTTP/2、HTTP/3 与队头阻塞 | P2 | net-dns | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K03-计算机网络/net-h2h3.md` |
| 寻址与连接 | `net-cdn` | CDN、边缘缓存与源站回源 | P1 | net-dns | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K03-计算机网络/net-cdn.md` |
| 应用层协议 | `net-webrtc` | WebRTC 实时媒体、ICE 与中继 | P2 | net-transport | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K03-计算机网络/net-webrtc.md` |
### 04 操作系统

主归属边界：并发与同步、内存与调度、I/O 与文件。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 并发与同步 | `os-process` | 进程、线程、协程的核心区别与死锁四条件 | P0 | py-ref | data/plan21.json: d16-2（已有任务正文） | `knowledge_base/K04-操作系统/os-process.md` |
| 内存与调度 | `os-memory` | 虚拟内存、页表、TLB 与缺页 | P0 | os-process | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K04-操作系统/os-memory.md` |
| I/O 与文件 | `os-io` | 阻塞、非阻塞与 I/O 多路复用 | P0 | os-process, net-tcp | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K04-操作系统/os-io.md` |
| 并发与同步 | `os-deadlock` | 锁、条件变量与死锁 | P0 | os-process | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K04-操作系统/os-deadlock.md` |
| 内存与调度 | `os-schedule` | 线程调度、上下文切换与负载 | P1 | os-process | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K04-操作系统/os-schedule.md` |
| I/O 与文件 | `os-files` | 文件描述符、inode 与零拷贝 | P1 | os-process | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K04-操作系统/os-files.md` |
| 并发与同步 | `os-syscall` | 用户态、内核态与系统调用 | P1 | os-process | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K04-操作系统/os-syscall.md` |
| 内存与调度 | `os-paging` | 分页、内存碎片与页面置换 | P1 | os-process | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K04-操作系统/os-paging.md` |
| I/O 与文件 | `os-disk` | 磁盘调度、顺序 I/O 与存储差异 | P2 | os-process | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K04-操作系统/os-disk.md` |
### 05 MySQL 数据库

主归属边界：架构与存储、索引结构、事务与版本、锁与并发、日志与恢复、SQL 与优化、复制与运维。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 架构与存储 | `mysql-architecture` | MySQL 逻辑架构与 InnoDB 为什么选 B+ 树索引 | P0 | net-tcp | data/plan21.json: d02-1（已有任务正文） | `knowledge_base/K05-MySQL 数据库/mysql-architecture.md` |
| 索引结构 | `mysql-covering` | 聚簇索引、二级索引、回表查询与覆盖索引 | P0 | mysql-secondary | data/plan21.json: d03-2（已有任务正文） | `knowledge_base/K05-MySQL 数据库/mysql-covering.md` |
| 索引结构 | `mysql-composite` | 联合索引、最左前缀原则与索引下推（ICP） | P0 | mysql-btree | data/plan21.json: d04-1（已有任务正文） | `knowledge_base/K05-MySQL 数据库/mysql-composite.md` |
| 事务与版本 | `mysql-acid` | 事务 ACID 与 4 种隔离级别（脏读/不可重复读/幻读） | P0 | mysql-sql | data/plan21.json: d06-1（已有任务正文） | `knowledge_base/K05-MySQL 数据库/mysql-acid.md` |
| 事务与版本 | `mysql-mvcc` | MVCC 多版本并发控制与 Next-Key Lock 临键锁 | P0 | mysql-acid | data/plan21.json: d08-2（已有任务正文） | `knowledge_base/K05-MySQL 数据库/mysql-mvcc.md` |
| 架构与存储 | `mysql-engines` | Server 层、优化器与存储引擎 | P1 | mysql-architecture | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-engines.md` |
| 索引结构 | `mysql-btree` | B+ 树页组织与页分裂 | P0 | algo-structures, mysql-architecture | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-btree.md` |
| 事务与版本 | `mysql-readview` | Read View 可见性规则 | P0 | mysql-mvcc | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-readview.md` |
| 锁与并发 | `mysql-locks` | 记录锁、间隙锁、临键锁与死锁 | P0 | mysql-acid, mysql-btree | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-locks.md` |
| 日志与恢复 | `mysql-redo` | Redo Log、WAL 与崩溃恢复 | P0 | mysql-acid | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-redo.md` |
| 日志与恢复 | `mysql-undo` | Undo Log、回滚与历史版本清理 | P1 | mysql-mvcc | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-undo.md` |
| 日志与恢复 | `mysql-binlog` | Binlog 与两阶段提交 | P0 | mysql-redo | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-binlog.md` |
| SQL 与优化 | `mysql-plan` | EXPLAIN、统计信息与慢 SQL | P0 | mysql-architecture | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-plan.md` |
| SQL 与优化 | `mysql-sql` | JOIN、聚合、NULL 与 SQL 正确性 | P0 | mysql-architecture | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-sql.md` |
| 复制与运维 | `mysql-replication` | 主从复制、GTID 与复制延迟 | P1 | mysql-binlog | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-replication.md` |
| 架构与存储 | `mysql-schema` | 范式、约束、数据类型与迁移 | P1 | mysql-sql | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-schema.md` |
| 索引结构 | `mysql-clustered` | 聚簇索引与主键选择 | P0 | mysql-btree | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-clustered.md` |
| 索引结构 | `mysql-secondary` | 二级索引与回表成本 | P1 | mysql-clustered | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-secondary.md` |
| 索引结构 | `mysql-icp` | 索引条件下推 ICP | P1 | mysql-composite | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-icp.md` |
| 事务与版本 | `mysql-isolation` | 隔离级别与读写异常 | P0 | mysql-acid | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-isolation.md` |
| 日志与恢复 | `mysql-commit` | 事务提交、刷盘策略与组提交 | P1 | mysql-binlog | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-commit.md` |
| 架构与存储 | `mysql-types` | CHAR、VARCHAR、字符集与比较规则 | P1 | mysql-architecture | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K05-MySQL 数据库/mysql-types.md` |
### 06 Redis 与缓存

主归属边界：命令与应用、缓存生命周期、一致性与集群。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 命令与应用 | `redis-types` | Redis 为什么这么快？底层数据结构与单线程模型 | P0 | net-tcp | data/plan21.json: d09-1（已有任务正文） | `knowledge_base/K06-Redis 与缓存/redis-types.md` |
| 缓存生命周期 | `redis-persistence` | Redis 持久化：RDB、AOF 与混合持久化 | P0 | redis-types | data/plan21.json: d10-1（已有任务正文） | `knowledge_base/K06-Redis 与缓存/redis-persistence.md` |
| 缓存生命周期 | `redis-failure` | 缓存穿透、缓存击穿、缓存雪崩的区别与标准解法 | P0 | redis-types | data/plan21.json: d11-1（已有任务正文） | `knowledge_base/K06-Redis 与缓存/redis-failure.md` |
| 一致性与集群 | `redis-lock` | Redis 分布式锁（SET NX EX + Lua 解锁）原理 | P1 | redis-types, sys-distributed | data/plan21.json: d14-2（已有任务正文）；knowledge_base/03-计算机八股/02-Redis数据结构、持久化与高并发缓存架构指南.md:166 | `knowledge_base/K06-Redis 与缓存/redis-lock.md` |
| 缓存生命周期 | `redis-eviction` | 过期删除与内存淘汰 | P0 | redis-types | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K06-Redis 与缓存/redis-eviction.md` |
| 一致性与集群 | `redis-consistency` | Cache-Aside 与数据库一致性 | P0 | redis-types, mysql-acid | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K06-Redis 与缓存/redis-consistency.md` |
| 一致性与集群 | `redis-cluster` | 复制、Sentinel、Cluster 与热点 | P1 | redis-types | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K06-Redis 与缓存/redis-cluster.md` |
| 命令与应用 | `redis-limiter` | 原子命令、Lua 与限流 | P1 | redis-types | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K06-Redis 与缓存/redis-limiter.md` |
### 07 FastAPI 与 Python 后端

主归属边界：接口与依赖、安全与数据、交付与可靠性。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 接口与依赖 | `backend-stream` | FastAPI 异步路由、Pydantic 与 SSE 流式打字机输出 | P0 | backend-di, net-stream, api-client | data/plan21.json: d10-3（已有任务正文） | `knowledge_base/K07-FastAPI 与 Python 后端/backend-stream.md` |
| 接口与依赖 | `backend-di` | ASGI 生命周期、路由与依赖注入 | P0 | py-async, net-http | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K07-FastAPI 与 Python 后端/backend-di.md` |
| 安全与数据 | `backend-auth` | 认证、授权、会话与 JWT | P0 | backend-di | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K07-FastAPI 与 Python 后端/backend-auth.md` |
| 安全与数据 | `backend-db` | 事务边界、ORM 与连接池 | P0 | backend-di, mysql-acid | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K07-FastAPI 与 Python 后端/backend-db.md` |
| 接口与依赖 | `backend-contract` | 分页、错误契约与接口版本 | P1 | backend-di | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K07-FastAPI 与 Python 后端/backend-contract.md` |
| 交付与可靠性 | `backend-test` | 单元、契约、集成与负载测试 | P0 | py-errors | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K07-FastAPI 与 Python 后端/backend-test.md` |
### 08 深度学习与 Transformer

主归属边界：深度学习基础、序列模型、表示与注意力。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 表示与注意力 | `llm-token` | 大模型怎么读懂文字：Token、Embedding 与 Transformer 鸟瞰 | P0 | dl-optimization | data/plan21.json: d01-2（已有任务正文） | `knowledge_base/K08-深度学习与 Transformer/llm-token.md` |
| 表示与注意力 | `llm-attention` | Self-Attention 自注意力与 RoPE 位置编码直觉 | P0 | llm-token | data/plan21.json: d02-2（已有任务正文） | `knowledge_base/K08-深度学习与 Transformer/llm-attention.md` |
| 深度学习基础 | `dl-optimization` | 损失函数、反向传播与优化器 | P0 | py-ref | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K08-深度学习与 Transformer/dl-optimization.md` |
| 深度学习基础 | `dl-generalization` | 训练验证划分、过拟合与正则化 | P0 | dl-optimization | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K08-深度学习与 Transformer/dl-generalization.md` |
| 序列模型 | `dl-transformer` | Transformer 层、残差与归一化 | P0 | llm-attention | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K08-深度学习与 Transformer/dl-transformer.md` |
| 深度学习基础 | `dl-pytorch` | PyTorch 张量、维度与自动求导 | P1 | dl-optimization | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K08-深度学习与 Transformer/dl-pytorch.md` |
| 表示与注意力 | `llm-attention-variants` | MHA、MQA、GQA 与 FlashAttention | P1 | llm-attention | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K08-深度学习与 Transformer/llm-attention-variants.md` |
| 表示与注意力 | `llm-moe` | MoE 路由、专家与负载均衡 | P2 | llm-attention | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K08-深度学习与 Transformer/llm-moe.md` |
| 深度学习基础 | `llm-scaling` | Scaling Law、计算预算与能力评测 | P2 | dl-generalization | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K08-深度学习与 Transformer/llm-scaling.md` |
| 序列模型 | `llm-reasoning` | CoT、推理预算与外部验证 | P2 | dl-transformer | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K08-深度学习与 Transformer/llm-reasoning.md` |
### 09 模型 API 与上下文工程

主归属边界：模型接口、提示设计、上下文工程。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 模型接口 | `api-sampling` | Sampling 采样参数（Temperature / Top-P）怎么调 | P1 | api-client | data/plan21.json: d04-3（已有任务正文） | `knowledge_base/K09-模型 API 与上下文工程/api-sampling.md` |
| 提示设计 | `api-prompt` | 生产级 Prompt 工程 5 步框架与防提示词注入 | P0 | api-client, llm-token | data/plan21.json: d07-1（已有任务正文） | `knowledge_base/K09-模型 API 与上下文工程/api-prompt.md` |
| 模型接口 | `api-structured` | 结构化输出（Structured Output）怎么做到稳定不崩？ | P0 | api-prompt | data/plan21.json: d12-1（已有任务正文）；knowledge_base/A1-Agent基础/02-LLM与Agent有什么区别？什么时候直接用LLM就够了？.md:11 | `knowledge_base/K09-模型 API 与上下文工程/api-structured.md` |
| 模型接口 | `api-client` | 模型 API 契约、超时与重试 | P0 | net-http, py-errors | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K09-模型 API 与上下文工程/api-client.md` |
| 上下文工程 | `api-context` | 上下文预算、压缩与前缀缓存 | P0 | llm-token, api-prompt | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K09-模型 API 与上下文工程/api-context.md` |
| 模型接口 | `api-tools-schema` | 工具 Schema 与结构化输出失败分支 | P1 | api-structured | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K09-模型 API 与上下文工程/api-tools-schema.md` |
### 10 RAG 全链路

主归属边界：摄入与更新、查询与生成、复杂数据源。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 查询与生成 | `rag-overview` | 什么是 RAG？为什么大模型需要「开卷考试」 | P0 | llm-token, api-prompt | data/plan21.json: d01-3（已有任务正文） | `knowledge_base/K10-RAG 全链路/rag-overview.md` |
| 摄入与更新 | `rag-pipeline` | RAG 完整双链路：离线建库 vs 在线检索 | P0 | rag-overview | data/plan21.json: d02-3（已有任务正文） | `knowledge_base/K10-RAG 全链路/rag-pipeline.md` |
| 摄入与更新 | `rag-chunk` | 文档解析坑点、Chunking 切分与父子块（Small-to-Big） | P0 | rag-pipeline | data/plan21.json: d04-2（已有任务正文） | `knowledge_base/K10-RAG 全链路/rag-chunk.md` |
| 查询与生成 | `rag-rewrite` | Query Rewrite 查询改写、Multi-Query 与 HyDE | P1 | rag-pipeline, search-hybrid | data/plan21.json: d10-2（已有任务正文） | `knowledge_base/K10-RAG 全链路/rag-rewrite.md` |
| 查询与生成 | `rag-grounding` | RAG 如何降低幻觉 + Lost in the Middle 现象 | P0 | rag-pipeline | data/plan21.json: d12-2（已有任务正文） | `knowledge_base/K10-RAG 全链路/rag-grounding.md` |
| 摄入与更新 | `rag-update` | RAG 文档增量更新与索引同步机制 | P1 | rag-chunk | data/plan21.json: d15-3（已有任务正文） | `knowledge_base/K10-RAG 全链路/rag-update.md` |
| 复杂数据源 | `rag-text2sql` | Text2SQL 与只读查询边界 | P1 | mysql-sql, rag-overview | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K10-RAG 全链路/rag-text2sql.md` |
| 复杂数据源 | `rag-graph` | GraphRAG 与关系检索 | P2 | rag-overview, algo-structures | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K10-RAG 全链路/rag-graph.md` |
### 11 Agent 决策与执行

主归属边界：决策与执行、运行状态、记忆与协作。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 决策与执行 | `agent-overview` | 什么是 AI Agent？它和普通 LLM / ChatGPT 的核心区别 | P0 | api-client, api-prompt | data/plan21.json: d01-4（已有任务正文） | `knowledge_base/K11-Agent 决策与执行/agent-overview.md` |
| 决策与执行 | `agent-tools` | Function Calling / Tool Calling 完整 4 步执行闭环 | P0 | agent-overview, api-tools-schema | data/plan21.json: d03-3（已有任务正文） | `knowledge_base/K11-Agent 决策与执行/agent-tools.md` |
| 决策与执行 | `agent-react` | ReAct 模式与 Agent Loop 防死循环护栏 | P0 | agent-tools | data/plan21.json: d05-2（已有任务正文） | `knowledge_base/K11-Agent 决策与执行/agent-react.md` |
| 记忆与协作 | `agent-memory` | Agent 三层记忆体系与长上下文压缩策略 | P1 | agent-overview, api-context | data/plan21.json: d13-2（已有任务正文） | `knowledge_base/K11-Agent 决策与执行/agent-memory.md` |
| 记忆与协作 | `agent-multi` | Single-Agent vs Multi-Agent 选型与 3 种协作模式 | P2 | agent-recovery, agent-memory | data/plan21.json: d17-1（已有任务正文） | `knowledge_base/K11-Agent 决策与执行/agent-multi.md` |
| 决策与执行 | `agent-planning` | 计划执行、反思与确定性验证 | P1 | agent-react | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K11-Agent 决策与执行/agent-planning.md` |
| 运行状态 | `agent-recovery` | 幂等执行、补偿与恢复点 | P0 | agent-tools, sys-distributed | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K11-Agent 决策与执行/agent-recovery.md` |
| 决策与执行 | `agent-research` | Deep Research 的证据搜集与交叉验证 | P1 | agent-planning | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K11-Agent 决策与执行/agent-research.md` |
### 12 框架与互操作协议

主归属边界：编排框架、状态编排、互操作协议。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 状态编排 | `fw-langgraph` | LangGraph 核心：State、Node、Edge 与条件循环图 | P1 | agent-react, py-types | data/plan21.json: d09-3（已有任务正文）；knowledge_base/04-大模型基础/03-大模型推理优化、量化压缩与模型选型边界（面试加分）.md:231 | `knowledge_base/K12-框架与互操作协议/fw-langgraph.md` |
| 状态编排 | `fw-checkpoint` | LangGraph Checkpointer 状态持久化与 Human-in-the-loop | P1 | fw-langgraph, agent-recovery | data/plan21.json: d11-2（已有任务正文） | `knowledge_base/K12-框架与互操作协议/fw-checkpoint.md` |
| 互操作协议 | `fw-mcp` | MCP（Model Context Protocol）协议架构与通信方式 | P1 | agent-tools, net-http | data/plan21.json: d15-1（已有任务正文）；knowledge_base/A1-Agent基础/03-Agent的四大核心组件是什么？（规划-记忆-工具-执行）.md:11 | `knowledge_base/K12-框架与互操作协议/fw-mcp.md` |
| 编排框架 | `fw-langchain` | LangChain 适配层与 Runnable 数据流 | P1 | api-client | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K12-框架与互操作协议/fw-langchain.md` |
| 编排框架 | `fw-llamaindex` | LlamaIndex 的 Document、Node 与检索流水线 | P1 | rag-pipeline | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K12-框架与互操作协议/fw-llamaindex.md` |
| 互操作协议 | `fw-a2a` | A2A Agent Card、任务与 Artifact | P2 | agent-recovery, net-http | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K12-框架与互操作协议/fw-a2a.md` |
| 互操作协议 | `fw-skills` | Agent Skills、渐进加载与执行边界 | P1 | agent-tools | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K12-框架与互操作协议/fw-skills.md` |
### 13 检索算法与向量存储

主归属边界：表示与度量、词法检索与过滤、近似索引、融合与重排。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 融合与重排 | `search-hybrid` | Embedding 向量检索 vs BM25 关键词检索 + RRF 融合 | P0 | search-metrics | data/plan21.json: d06-2（已有任务正文） | `knowledge_base/K13-检索算法与向量存储/search-hybrid.md` |
| 融合与重排 | `search-rerank` | Rerank 重排原理：Bi-Encoder vs Cross-Encoder | P1 | search-hybrid | data/plan21.json: d09-2（已有任务正文） | `knowledge_base/K13-检索算法与向量存储/search-rerank.md` |
| 表示与度量 | `search-metrics` | 余弦、点积、L2 与向量归一化 | P0 | llm-token | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K13-检索算法与向量存储/search-metrics.md` |
| 近似索引 | `search-hnsw` | HNSW 图搜索与召回延迟权衡 | P1 | search-metrics, algo-structures | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K13-检索算法与向量存储/search-hnsw.md` |
| 近似索引 | `search-ivf` | IVF、PQ 与压缩检索 | P2 | search-metrics | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K13-检索算法与向量存储/search-ivf.md` |
| 词法检索与过滤 | `search-engine` | 倒排索引、BM25 与搜索引擎 | P1 | algo-structures, net-http | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K13-检索算法与向量存储/search-engine.md` |
| 词法检索与过滤 | `search-acl` | 多租户过滤、预过滤与后过滤 | P0 | backend-auth, search-metrics | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K13-检索算法与向量存储/search-acl.md` |
### 14 训练、量化与模型部署

主归属边界：训练与对齐、推理与压缩、部署与容量。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 推理与压缩 | `inference-kv` | 大模型推理两阶段（Prefill / Decode）与 KV Cache | P0 | dl-transformer | data/plan21.json: d08-3（已有任务正文）；knowledge_base/A2-LLM核心/03-大模型推理两阶段Prefill与Decode，以及KV-Cache加速原理.md:1 | `knowledge_base/K14-训练、量化与模型部署/inference-kv.md` |
| 部署与容量 | `inference-vllm` | vLLM 推理加速原理：PagedAttention 与 Continuous Batching | P1 | inference-kv, train-deploy | data/plan21.json: d13-1（已有任务正文） | `knowledge_base/K14-训练、量化与模型部署/inference-vllm.md` |
| 训练与对齐 | `train-finetune` | 预训练、SFT、DPO、LoRA 与 Prompt/RAG/微调选型 | P1 | train-data | data/plan21.json: d16-1（已有任务正文） | `knowledge_base/K14-训练、量化与模型部署/train-finetune.md` |
| 推理与压缩 | `train-quant` | 权重量化、激活量化与 KV 量化 | P1 | inference-kv | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K14-训练、量化与模型部署/train-quant.md` |
| 训练与对齐 | `train-data` | SFT 数据、偏好数据与评测隔离 | P0 | dl-optimization, dl-generalization | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K14-训练、量化与模型部署/train-data.md` |
| 部署与容量 | `train-deploy` | 模型服务容量、并行与回滚 | P0 | inference-kv, sys-docker | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K14-训练、量化与模型部署/train-deploy.md` |
### 15 开发运维与系统设计

主归属边界：开发与交付、分布式与数据流、容量与架构。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 开发与交付 | `sys-docker` | Docker 镜像、容器、Volume 数据卷与分层缓存 | P0 | sys-linux | data/plan21.json: d17-2（已有任务正文） | `knowledge_base/K15-开发运维与系统设计/sys-docker.md` |
| 开发与交付 | `sys-linux` | Linux 线上五步排障法、OOM 定位与软硬链接 | P0 | os-process | data/plan21.json: d18-1（已有任务正文） | `knowledge_base/K15-开发运维与系统设计/sys-linux.md` |
| 分布式与数据流 | `sys-queue` | 高并发异步任务队列（Redis + Celery/ARQ）与限流降级 | P1 | sys-mq, py-async | data/plan21.json: d18-2（已有任务正文） | `knowledge_base/K15-开发运维与系统设计/sys-queue.md` |
| 容量与架构 | `sys-integration` | 21 天全链路串讲：把 6 大知识框架连成一张网 | P1 | rag-pipeline, backend-di, agent-tools | data/plan21.json: d21-1（已有任务正文） | `knowledge_base/K15-开发运维与系统设计/sys-integration.md` |
| 开发与交付 | `sys-git` | Git 提交图、分支、合并与回退 | P0 | py-ref | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K15-开发运维与系统设计/sys-git.md` |
| 分布式与数据流 | `sys-distributed` | 超时、幂等、一致性与分布式故障 | P0 | net-tcp, mysql-acid | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K15-开发运维与系统设计/sys-distributed.md` |
| 分布式与数据流 | `sys-mq` | 消息队列、确认、重试与死信 | P0 | sys-distributed | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K15-开发运维与系统设计/sys-mq.md` |
| 容量与架构 | `sys-design` | 容量估算、排队与系统设计 | P1 | sys-distributed | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K15-开发运维与系统设计/sys-design.md` |
| 分布式与数据流 | `sys-kafka` | Kafka 分区、消费位点与积压排障 | P1 | sys-mq | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K15-开发运维与系统设计/sys-kafka.md` |
### 16 AI 应用质量、安全与成本

主归属边界：效果评测、安全边界、运行观测、性能与成本。

| 专题 | 稳定 ID | 独立知识点 | 优先级 | 前置 | 原有证据 / 判定 | 正文 |
| --- | --- | --- | --- | --- | --- | --- |
| 效果评测 | `quality-rag-eval` | RAG 量化评估（Recall@K / MRR / RAGAS）与线上二分排障法 | P0 | quality-eval, rag-pipeline | data/plan21.json: d14-1（已有任务正文） | `knowledge_base/K16-AI 应用质量、安全与成本/quality-rag-eval.md` |
| 安全边界 | `quality-agent` | Agent 安全防越权、可观测性 Trace 与效果评估体系 | P1 | quality-security | data/plan21.json: d19-1（已有任务正文） | `knowledge_base/K16-AI 应用质量、安全与成本/quality-agent.md` |
| 效果评测 | `quality-eval` | 评测集、指标与回归门禁 | P0 | llm-token, backend-test | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K16-AI 应用质量、安全与成本/quality-eval.md` |
| 运行观测 | `quality-observe` | Trace、Metrics、Logs 与故障定位 | P0 | backend-di | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K16-AI 应用质量、安全与成本/quality-observe.md` |
| 性能与成本 | `quality-cost` | TTFT、TPOT、吞吐与单位任务成本 | P1 | quality-observe, inference-kv | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K16-AI 应用质量、安全与成本/quality-cost.md` |
| 安全边界 | `quality-security` | 提示词注入、越权与数据外泄 | P0 | agent-tools, backend-auth | 未按当前证据规则定位；需进一步比对，不据此判定缺失 | `knowledge_base/K16-AI 应用质量、安全与成本/quality-security.md` |
