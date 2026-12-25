#!/usr/bin/env python3
"""Generate V2.3 数字王国·20以内成长世界 curriculum (8 regions × 6 lessons, 240 tasks).

Every task includes `mathCheck` (canonical true arithmetic) and `strategyTag`
so the strict validator can verify every generated equation and strategy record.
Run: python scripts/generate_v23_curriculum.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data" / "lessons" / "v23_growth_world.json"

REGION_INFO = {
    "garden": {"week": 13, "title": "数字花园", "mascot": "🐰", "decos": [
        ("deco_ng_sprout", "嫩绿小芽", "🌱"), ("deco_ng_tulip", "花园郁金香", "🌷"),
        ("deco_ng_sunflower", "向阳花", "🌻"), ("deco_ng_clover", "幸运草", "🍀"),
        ("deco_ng_tree", "丰收果树", "🌳"), ("deco_ng_basket", "满筐苹果", "🧺"),
    ]},
    "split": {"week": 14, "title": "分合城堡", "mascot": "🐻", "decos": [
        ("deco_ng_brick", "城堡积木", "🧱"), ("deco_ng_castle", "分合小城堡", "🏰"),
        ("deco_ng_chest", "双宝箱", "🎁"), ("deco_ng_key", "金钥匙", "🔑"),
        ("deco_ng_gem", "智慧宝石", "💎"), ("deco_ng_chalice", "城堡奖杯", "🏆"),
    ]},
    "add": {"week": 15, "title": "加法乐园", "mascot": "🐰", "decos": [
        ("deco_ng_orchard", "快乐果园", "🍊"), ("deco_ng_carrot", "萝卜篮子", "🥕"),
        ("deco_ng_train", "加法小火车", "🚂"), ("deco_ng_frog", "跳跳蛙", "🐸"),
        ("deco_ng_map", "寻宝地图", "🗺️"), ("deco_ng_crown", "小加法王冠", "👑"),
    ]},
    "sub": {"week": 16, "title": "减法海湾", "mascot": "🐱", "decos": [
        ("deco_ng_candy", "甜糖果", "🍬"), ("deco_ng_fish", "回家小鱼", "🐟"),
        ("deco_ng_teddy", "抱抱熊", "🧸"), ("deco_ng_scale", "比较小天平", "⚖️"),
        ("deco_ng_shell", "海湾贝壳", "🐚"), ("deco_ng_anchor", "安全小锚", "⚓"),
    ]},
    "maketen": {"week": 17, "title": "凑十魔法屋", "mascot": "🐇", "decos": [
        ("deco_ng_ten", "十格魔法板", "🔟"), ("deco_ng_hands", "好朋友手拉手", "🤝"),
        ("deco_ng_box", "魔法搬运箱", "📦"), ("deco_ng_rabbit", "凑十兔", "🐇"),
        ("deco_ng_rainbow", "十色彩虹", "🌈"), ("deco_ng_hat", "魔法帽", "🎩"),
    ]},
    "bridge": {"week": 18, "title": "进退位冒险桥", "mascot": "🦊", "decos": [
        ("deco_ng_bridge", "彩虹冒险桥", "🌉"), ("deco_ng_up", "向前箭头", "⬆️"),
        ("deco_ng_down", "回头箭头", "⬇️"), ("deco_ng_loop", "互逆循环圈", "🔁"),
        ("deco_ng_abacus", "三角尺", "📐"), ("deco_ng_target", "勇士靶心", "🎯"),
    ]},
    "shop": {"week": 19, "title": "数字购物街", "mascot": "🐼", "decos": [
        ("deco_ng_cart", "购物小车", "🛒"), ("deco_ng_coin", "闪亮金币", "🪙"),
        ("deco_ng_cake", "生日蛋糕", "🎂"), ("deco_ng_gift", "礼物盒", "🎁"),
        ("deco_ng_truck", "送货小车", "🚚"), ("deco_ng_bag", "购物袋", "🛍️"),
    ]},
    "challenge": {"week": 20, "title": "数字挑战岛", "mascot": "🦉", "decos": [
        ("deco_ng_lock", "黄金密码锁", "🔐"), ("deco_ng_mystery", "神秘礼包", "❓"),
        ("deco_ng_maze", "迷宫指南针", "🧭"), ("deco_ng_bulb", "智慧灯泡", "💡"),
        ("deco_ng_detective", "侦探帽", "🎩"), ("deco_ng_medal", "小小数学家奖章", "🏅"),
    ]},
}

LESSONS = []


def vw(kind, **data):
    return {"kind": kind, "data": data}


def part_whole(whole, left, right, title=""):
    return vw("part-whole", whole=whole, left=left, right=right, title=title)


def apple_groups(left, right, emoji="🍎", right_emoji=None):
    d = {"left": left, "right": right, "emoji": emoji}
    if right_emoji:
        d["rightEmoji"] = right_emoji
    return vw("apple-groups", **d)


def ten_bundles(tens, ones):
    return vw("ten-frame", mode="bundles", tens=tens, ones=ones)


def ten_frame(first, second, frames=None):
    d = {"mode": "dots", "first": first, "second": second}
    if frames is not None:
        d["frames"] = frames
    return vw("ten-frame", **d)


def emoji_row(items, group_by=5):
    return vw("emoji-row", items=items, groupBy=group_by)


def compare_bars(items):
    return vw("compare-bars", mode="blocks", items=items)


def number_line_visual(min_v, max_v, **kw):
    return vw("number-line", min=min_v, max=max_v, **kw)


def clue_cards(clues):
    return vw("clue-cards", clues=clues)


def coin_shop(items):
    return vw("coin-shop", items=items)


def opt(oid, label, emoji=None, why=None):
    o = {"id": oid, "label": label}
    if emoji:
        o["emoji"] = emoji
    if why:
        o["distractorPurpose"] = why
    return o


def finish_task(t, strategy, math_check=None, transfer=False):
    if isinstance(strategy, (list, tuple)):
        strategy = strategy
    if transfer:
        t["isTransfer"] = True
    t["strategyTag"] = strategy
    if math_check is not None:
        t["mathCheck"] = math_check
    t["successMessage"] = t.get("successMessage") or "太棒了！你的小脑袋转得又快又清楚！"
    t["explanation"] = t.get("explanation") or f"我们一起核对一下：{math_check}。"
    return t


def C(tid, title, prompt, visual, options, valid, hint, concrete, *, diff=1,
      strategy="direct-count", math_check=None, success=None, explanation=None,
      transfer=False, multi_note=None):
    t = {
        "id": tid, "title": title, "prompt": prompt, "engine": "choice",
        "difficulty": diff, "options": options, "validAnswers": valid,
        "hint": hint, "concreteTip": concrete,
    }
    if visual is not None:
        t["visual"] = visual
    if multi_note:
        t["allowAnyValidNote"] = multi_note
    if success:
        t["successMessage"] = success
    if explanation:
        t["explanation"] = explanation
    return finish_task(t, strategy, math_check, transfer)


def Q(tid, title, prompt, mode, item_emoji, item_name, total, buckets, hint, concrete,
      *, initial=None, target=None, required=None, forbid_zero=False, diff=1,
      strategy="direct-count", math_check=None, success=None, explanation=None, transfer=False):
    t = {
        "id": tid, "title": title, "prompt": prompt, "engine": "quantity",
        "difficulty": diff, "mode": mode, "itemEmoji": item_emoji, "itemName": item_name,
        "totalItems": total, "buckets": buckets, "hint": hint, "concreteTip": concrete,
    }
    if initial is not None:
        t["initialCount"] = initial
    if target is not None:
        t["targetTotal"] = target
    if required is not None:
        t["requiredUniqueSolutions"] = required
    if forbid_zero:
        t["forbidZero"] = True
    if success:
        t["successMessage"] = success
    if explanation:
        t["explanation"] = explanation
    return finish_task(t, strategy, math_check, transfer)


def bucket(bid, label, emoji, target_count=None):
    b = {"id": bid, "label": label, "emoji": emoji}
    if target_count is not None:
        b["targetCount"] = target_count
    return b


def S(tid, title, prompt, mode, tokens, hint, concrete, *, diff=1, strategy="decompose",
      math_check=None, success=None, explanation=None, transfer=False, **extra):
    t = {
        "id": tid, "title": title, "prompt": prompt, "engine": "sort-order",
        "difficulty": diff, "mode": mode, "tokens": tokens,
        "hint": hint, "concreteTip": concrete,
    }
    t.update(extra)
    if success:
        t["successMessage"] = success
    if explanation:
        t["explanation"] = explanation
    return finish_task(t, strategy, math_check, transfer)


def token(tid, label, emoji):
    return {"id": tid, "label": label, "emoji": emoji}


def num_tokens(values, emoji="🔢"):
    return [token(str(v), str(v), emoji) for v in values]


def slot(sid, fixed=None, expected=None):
    s = {"id": sid}
    if fixed is not None:
        s["fixedTokenId"] = str(fixed)
    if expected is not None:
        s["expectedTokenIds"] = [str(x) for x in (expected if isinstance(expected, list) else [expected])]
    return s


def MT(tid, title, prompt, mode, left, right, total, item_emoji, item_name,
       hint, concrete, *, subtract=None, diff=1, math_check=None, success=None,
       explanation=None, transfer=False, strategy=None):
    answer = total + 0 if mode == "add" else total - subtract
    if mode == "add":
        answer = left + right
        choices = sorted({max(1, answer - 1), answer, answer + 1})
    else:
        choices = sorted({max(1, answer - 1), answer, answer + 1})
    t = {
        "id": tid, "title": title, "prompt": prompt, "engine": "make-ten",
        "difficulty": diff, "mode": mode, "leftCount": left, "rightCount": right,
        "totalCount": total, "itemEmoji": item_emoji, "itemName": item_name,
        "choices": choices, "validAnswers": [str(answer)],
        "hint": hint, "concreteTip": concrete,
    }
    if subtract is not None:
        t["subtractCount"] = subtract
    if success:
        t["successMessage"] = success
    if explanation:
        t["explanation"] = explanation
    return finish_task(t, strategy or "make-ten", math_check, transfer)


def NJ(tid, title, prompt, start, delta, jumper, hint, concrete, *, min_v=0, max_v=20,
       diff=1, math_check=None, success=None, explanation=None, transfer=False, strategy=None):
    ans = start + delta
    t = {
        "id": tid, "title": title, "prompt": prompt, "engine": "number-jump",
        "difficulty": diff, "start": start, "delta": delta, "min": min_v, "max": max_v,
        "jumperEmoji": jumper, "validAnswers": [str(ans)],
        "hint": hint, "concreteTip": concrete,
    }
    if success:
        t["successMessage"] = success
    if explanation:
        t["explanation"] = explanation
    if strategy is None:
        strategy = "direct-count" if abs(delta) <= 3 else "make-ten"
    return finish_task(t, strategy, math_check, transfer)


def CL(tid, title, prompt, answer, digits, hint, concrete, *, visual=None, diff=1,
       strategy="inverse", math_check=None, success=None, explanation=None, transfer=False,
       initial=None):
    ans = str(answer)
    t = {
        "id": tid, "title": title, "prompt": prompt, "engine": "code-lock",
        "difficulty": diff, "digits": digits, "validAnswers": [ans],
        "hint": hint, "concreteTip": concrete,
    }
    if visual is not None:
        t["visual"] = visual
    if initial is not None:
        t["initialDigits"] = initial
    if success:
        t["successMessage"] = success
    if explanation:
        t["explanation"] = explanation
    return finish_task(t, strategy, math_check, transfer)


def GP(tid, title, prompt, rows, cols, start, goal, mover, goal_emoji, obstacles,
       hint, concrete, *, must_collect=None, diff=2, require_shortest=True,
       transfer=False, success=None, explanation=None):
    t = {
        "id": tid, "title": title, "prompt": prompt, "engine": "grid-path",
        "difficulty": diff, "rows": rows, "cols": cols,
        "start": {"r": start[0], "c": start[1]}, "goal": {"r": goal[0], "c": goal[1]},
        "moverEmoji": mover, "goalEmoji": goal_emoji,
        "obstacles": [{"r": r, "c": c, "emoji": e} for r, c, e in obstacles],
        "hint": hint, "concreteTip": concrete,
    }
    if must_collect:
        t["mustCollect"] = [{"r": r, "c": c, "emoji": e} for r, c, e in must_collect]
    if require_shortest:
        t["requireShortest"] = True
    if success:
        t["successMessage"] = success
    if explanation:
        t["explanation"] = explanation
    t["strategyTag"] = "mixed"
    if transfer:
        t["isTransfer"] = True
    t["successMessage"] = t.get("successMessage") or "太棒了！你找到了正确的路线！"
    t["explanation"] = t.get("explanation") or "先看清楚起点、终点和障碍，再一步一步绕过去。"
    return t


def add_lesson(region, seq, title, subtitle, story, goal, tasks):
    code = f"NG{(list(REGION_INFO).index(region) * 6) + seq:02d}"
    info = REGION_INFO[region]
    deco_id, deco_name, deco_emoji = info["decos"][seq - 1]
    LESSONS.append({
        "id": code, "code": code, "moduleId": "number", "stage": 4, "week": info["week"],
        "order": seq, "regionId": region, "regionOrder": seq,
        "title": title, "subtitle": subtitle, "story": story,
        "mascot": info["mascot"], "learningGoal": goal,
        "reflectionPrompt": f"说说你是怎么找到答案的？可以把你的方法讲给爸爸妈妈听。",
        "estimatedMinutes": 8,
        "recommendedLevel": 1 if seq <= 2 else (2 if seq <= 4 else 3),
        "rewardDecoration": {"id": deco_id, "name": deco_name, "emoji": deco_emoji},
        "tasks": tasks,
    })


# ============================================================
# 01 数字花园 · 认识 11—20
# ============================================================
add_lesson(
    "garden", 1, "苹果大丰收", "数一数 11—20",
    "果园里红苹果大丰收！小猪一家把苹果装进两个果篮，请你帮他们数清楚一共有多少个。",
    "在果篮里准确点数 11—20 个物品，并理解 1 个十和几个一合起来是多少。",
    [
        C("NG01-T1", "两个果篮一共几个苹果", "左边果篮有 6 个苹果，右边果篮也有 6 个苹果，合起来一共有几个？",
          apple_groups(6, 6),
          [opt("11", "11 个", why="少数了一个"), opt("12", "12 个"), opt("13", "13 个", why="多数了一个")],
          ["12"], "先数左边 6 个，再接着往下数右边：7、8、9、10、11、12。", "把两个果篮的苹果想象成 6 和 6，合起来就是 12 个。",
          math_check="6+6=12", success="数得真清楚！12 个苹果都逃不过你的眼睛！",
          explanation="左边 6 个，右边 6 个，6 + 6 = 12，一共有 12 个苹果。"),
        C("NG01-T2", "一捆和五个是几个", "1 捆小棒是 10 根，旁边还有 5 根单根的小棒，合起来是多少？",
          ten_bundles(1, 5),
          [opt("14", "14", why="把 5 根数成了 4 根"), opt("15", "15"), opt("16", "16", why="多数了 1 根")],
          ["15"], "1 捆就是 1 个十，10 接着数 5 个：11、12、13、14、15。", "10 和 5 合起来就是 15。",
          math_check="10+5=15", success="你真会看十和几个一！", explanation="1 个十是 10，再加 5 个一，10 + 5 = 15。"),
        Q("NG01-T3", "把果盘添到 14 个", "盘子里现在有 11 个苹果，客人要 14 个苹果。请点“＋”添上几个，刚好变成 14 个。",
          "adjust-count", "🍎", "苹果", 18, [bucket("plate", "果盘（目标 14 个）", "🍽️", 14)],
          "现在 11 个，接着数到 14：12、13、14，一共要添 3 个。", "每点一下“＋”，就数下一个数：11→12→13→14。",
          initial=11, target=14, diff=2, strategy="direct-count", math_check="11+3=14",
          success="你从 11 接着数到了 14！", explanation="11 再添 3 个就是 14 个，11 + 3 = 14。"),
        C("NG01-T4", "谁摘的苹果多", "小熊摘了 14 个苹果，小兔摘了 12 个苹果。谁摘得多？",
          compare_bars([{"label": "小熊", "count": 14, "color": "#ef6f6c"}, {"label": "小兔", "count": 12, "color": "#6c9df5"}]),
          [opt("bear", "小熊多", "🐻"), opt("rabbit", "小兔多", "🐰", "只看谁摘得早"),
           opt("same", "一样多", why="没有比较两个数")],
          ["bear"], "两个数都超过 10 了，先看十位都是 1，再比个位 4 和 2。", "14 的个位是 4，12 的个位是 2，4 比 2 大。",
          math_check="14>12", success="对啦！14 比 12 多 2 个。", explanation="14 和 12 都是十几，个位 4 大于 2，所以 14 > 12，小熊摘得多。"),
        Q("NG01-T5", "把 15 个苹果装进两个篮子", "一共 15 个苹果，要装进大篮和小篮，大篮装 8 个，小篮装 7 个。请把苹果全部分好。",
          "distribute-exact", "🍎", "苹果", 15,
          [bucket("big", "大篮子（要 8 个）", "🧺", 8), bucket("small", "小篮子（要 7 个）", "🧺", 7)],
          "先往大篮子里放 8 个，剩下的 15 - 8 = 7 个正好放进小篮子。", "放一个数一个，看看每个篮子上写的数字够不够。",
          diff=2, strategy="decompose", math_check="8+7=15", transfer=True,
          success="大篮 8 个、小篮 7 个，15 个苹果刚好分完！", explanation="8 个和 7 个合起来是 15 个，8 + 7 = 15。"),
    ]
)
add_lesson(
    "garden", 2, "十个小伙伴", "一个十和几个一",
    "数字王国的小棒们排好队：每 10 根捆成一捆，剩下的单根站旁边。一个十和几个一，就是十几。",
    "理解 11—20 是由 1 个十和几个一组成的，会看图说出十几。",
    [
        C("NG02-T1", "一捆和六个一", "1 捆小棒和 6 根单根小棒，合起来是几个十和几个一？",
          ten_bundles(1, 6),
          [opt("a", "1 个十和 6 个一"), opt("b", "6 个十和 1 个一", why="把十位和个位说反了"), opt("c", "1 个十和 5 个一", why="漏数一根")],
          ["a"], "一捆就是 1 个十，旁边的 6 根是 6 个一。", "用手先指整捆，再指单根：一个十、六个一。",
          math_check="10+6=16", success="说得真准确！这是 1 个十和 6 个一。", explanation="1 个十和 6 个一合起来是 16。"),
        CL("NG02-T2", "小棒密码锁", "1 捆小棒和 8 根单根小棒，合起来是多少？请拨出密码。",
           18, 2, "1 捆是 10，再添 8 根就是 18。", "十位拨 1，个位拨 8。",
           visual=ten_bundles(1, 8), math_check="10+8=18", success="密码 18，小棒门打开啦！",
           explanation="1 个十和 8 个一合起来是 18。"),
        C("NG02-T3", "13 里有几个一", "数字 13 里面，除了 1 个十，还有几个一？",
          part_whole(13, 10, "?", "13 的组成"),
          [opt("1", "1 个一", why="把十位当成了个位"), opt("3", "3 个一"), opt("13", "13 个一", why="把整个数当成了个位")],
          ["3"], "13 的十位是 1 表示 1 个十，个位是 3 表示 3 个一。", "13 = 10 + 3，所以是 1 个十和 3 个一。",
          math_check="10+3=13", success="对极了！13 是 1 个十和 3 个一。", explanation="13 = 10 + 3，十位上的 1 表示 1 个十，个位上的 3 表示 3 个一。"),
        S("NG02-T4", "补全小棒算式", "10 根小棒再加几根才是 15 根？把正确的数字积木放进问号格。",
          "fill-blanks",
          num_tokens([3, 4, 5, 6, 10, 15]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "从 10 接着数到 15：11、12、13、14、15，一共数了 5 个数。", "10 + 5 = 15，问号格里应该是 5。",
          diff=2, strategy="decompose", math_check="10+5=15",
          slots=[slot("s1", fixed=10), slot("s2", fixed="+"), slot("s3", expected=5), slot("s4", fixed="="), slot("s5", fixed=15)],
          success="算式补全啦：10 + 5 = 15！", explanation="1 个十和 5 个一合起来是 15，10 + 5 = 15。"),
        C("NG02-T5", "17 里有几个一", "17 = 10 + □，方框里应该填几？",
          part_whole(17, 10, "?", "17 的组成"),
          [opt("6", "6", why="少数了 1 个"), opt("7", "7"), opt("8", "8", why="多数了 1 个")],
          ["7"], "17 的个位是 7，表示 7 个一。", "10 再添 7 个就是 17。",
          diff=2, strategy="inverse", math_check="10+7=17", transfer=True,
          success="没错！17 = 10 + 7。", explanation="17 是 1 个十和 7 个一，所以 17 = 10 + 7。"),
    ]
)
add_lesson(
    "garden", 3, "数字停车场", "数序与相邻数",
    "停车场里停着一排排小汽车，每辆车上都有一个数字。请你帮管理员把数字按顺序排好。",
    "在 11—20 的范围内按从小到大或从大到小排序，并找出相邻数。",
    [
        S("NG03-T1", "停车场从小到大排队", "小汽车乱停啦！请把 11、13、15、17、19 按从小到大的顺序排好（点两张卡片交换，或拖动）。",
          "order-all", num_tokens([11, 13, 15, 17, 19], "🚗"),
          "从最小的 11 开始，每次多 2：11、13、15、17、19。", "先找最小的 11 放最左边，再找比它大一点的。",
          math_check="11<13<15<17<19",
          validOrders=[[str(x) for x in sorted([11, 13, 15, 17, 19])]],
          success="小汽车排得整整齐齐！", explanation="从 11 开始，每次多 2，顺序是 11、13、15、17、19。"),
        S("NG03-T2", "停车场从大到小排队", "这次请把 12、14、16、18、20 按从大到小的顺序排好。",
          "order-all", num_tokens([12, 14, 16, 18, 20], "🚙"),
          "从最大的 20 开始，每次少 2：20、18、16、14、12。", "先找出最大的 20 放最左边。",
          diff=2, math_check="20>18>16>14>12",
          validOrders=[[str(x) for x in sorted([12, 14, 16, 18, 20], reverse=True)]],
          success="从大到小也难不倒你！", explanation="从 20 开始，每次少 2，顺序是 20、18、16、14、12。"),
        C("NG03-T3", "15 后面是几", "停车场里 12、13、14、15 排成一排，15 后面接着的数字是几？",
          number_line_visual(11, 18, highlight=15),
          [opt("16", "16"), opt("17", "17", why="跳过了 16"), opt("11", "11", why="以为排到头了")],
          ["16"], "15 再往后数 1 个就是 16。", "从 15 接着数：16。",
          math_check="15+1=16", success="对！15 的后面是 16。", explanation="按顺序数，15 后面紧挨着的数是 16。"),
        S("NG03-T4", "找找中间少了哪辆车", "数字车队 11、13、?、17、19，中间少了一辆，请把正确的数字放进问号格。",
          "fill-blanks", num_tokens([11, 13, 14, 15, 16, 17, 19], "🚗"),
          "13 再添 2 就是 15，15 再添 2 就是 17。", "看看 13 和 17 中间隔着一个数，是 15。",
          diff=2, math_check="13+2=15",
          slots=[slot("s1", fixed=11), slot("s2", fixed=13), slot("s3", expected=15), slot("s4", fixed=17), slot("s5", fixed=19)],
          success="少掉的 15 号小汽车回来啦！", explanation="这排数是每次多 2：11、13、15、17、19。"),
        NJ("NG03-T5", "小汽车往前开 3 格", "14 号小汽车停在车位上，往前开 3 格会到几号车位？用数轴小青蛙跳一跳来验证。",
           14, 3, "🚗", "从 14 开始，向右跳 3 格：15、16、17。", "跳 1 格数 1，跳满 3 格看看停在哪。",
           diff=1, math_check="14+3=17", transfer=True,
           success="小汽车停到了 17 号车位！", explanation="14 往前开 3 格，14 + 3 = 17。"),
    ]
)
add_lesson(
    "garden", 4, "谁多谁少", "20 以内比较",
    "花园里两队小动物在摘水果，红队和蓝队的篮子都装得满满的。谁多谁少？多几个？",
    "通过一一对应和比较条比较 20 以内数量，理解“多几个、少几个”。",
    [
        C("NG04-T1", "红队和蓝队谁多", "红队摘了 13 个，蓝队摘了 15 个。哪一队摘得多？",
          compare_bars([{"label": "红队", "count": 13, "color": "#ef6f6c"}, {"label": "蓝队", "count": 15, "color": "#6c9df5"}]),
          [opt("red", "红队多"), opt("blue", "蓝队多"), opt("same", "一样多", why="没有比较个位")],
          ["blue"], "都是十几，十位相同，比个位：3 和 5 哪个大？", "15 的个位 5 比 13 的个位 3 大。",
          math_check="15>13", success="蓝队摘得更多！", explanation="15 > 13，蓝队比红队多 2 个。"),
        C("NG04-T2", "右边多几个", "左边有 12 个苹果，右边有 14 个苹果，右边比左边多几个？",
          compare_bars([{"label": "左边", "count": 12, "color": "#f3b74c"}, {"label": "右边", "count": 14, "color": "#5dbd8a"}]),
          [opt("1", "多 1 个", why="只看了相差一点"), opt("2", "多 2 个"), opt("3", "多 3 个", why="把 14 数成了 15")],
          ["2"], "把 12 和 14 一一对应，右边多出来的就是 14 - 12。", "14 比 12 多 2，因为 12 + 2 = 14。",
          diff=2, strategy="inverse", math_check="14-12=2", success="对！右边比左边多 2 个。", explanation="14 - 12 = 2，右边比左边多 2 个。"),
        Q("NG04-T3", "添到和 14 一样多", "盘子里有 11 个苹果，客人要 14 个才够。请添上几个，让盘子变成 14 个？",
          "adjust-count", "🍎", "苹果", 18, [bucket("plate", "果盘（目标 14 个）", "🍽️", 14)],
          "从 11 数到 14，数了 3 个数，所以要添 3 个。", "11 + 3 = 14，添 3 个就一样多。",
          initial=11, target=14, diff=2, strategy="inverse", math_check="11+3=14",
          success="盘子里正好 14 个苹果啦！", explanation="14 - 11 = 3，添上 3 个就变成 14 个。"),
        C("NG04-T4", "18 和 16 哪个大", "数字宝宝 16 和 18 在比大小，哪个数更大？",
          compare_bars([{"label": "16", "count": 16, "color": "#f3b74c"}, {"label": "18", "count": 18, "color": "#6c9df5"}]),
          [opt("16", "16 更大", why="只看数字长什么样"), opt("18", "18 更大"), opt("same", "一样大", why="没有比较个位")],
          ["18"], "都是十几，个位 8 大于 6。", "从 16 往后数：17、18，18 排在后面所以更大。",
          math_check="18>16", success="18 比 16 大！", explanation="18 排在 16 后面，18 > 16。"),
        C("NG04-T5", "15 比 12 大几", "两个数 15 和 12，哪个数大？大几个？",
          compare_bars([{"label": "12", "count": 12, "color": "#6c9df5"}, {"label": "15", "count": 15, "color": "#ef6f6c"}]),
          [opt("a", "15 大，大 3", why=None), opt("b", "12 大，大 3", why="把大小说反了"), opt("c", "15 大，大 2", why="数错相差数")],
          ["a"], "15 - 12 = 3，15 比 12 多 3。", "从 12 数到 15：13、14、15，一共 3 步。",
          diff=2, strategy="inverse", math_check="15-12=3", transfer=True,
          success="完全正确：15 比 12 大 3！", explanation="15 > 12，15 - 12 = 3，所以 15 比 12 大 3。"),
    ]
)
add_lesson(
    "garden", 5, "数字接龙", "接着数、倒着数",
    "花园里的小火车车厢排成数字接龙，有的一节一节往后加 1，有的往前减 1。请你把断掉的数字接上。",
    "在 11—20 范围内熟练进行 +1、-1 和 +2、-2 的接龙，并能用数轴验证。",
    [
        NJ("NG05-T1", "从 12 往右跳 3 格", "数字接龙：12，接着往后数 3 个是多少？请让小青蛙从 12 向右跳 3 格。",
           12, 3, "🐸", "12 往右跳 1 格是 13，跳 3 格：13、14、15。", "一格一格往右跳，边跳边数。",
           math_check="12+3=15", success="12 接上 15，接龙成功！", explanation="12 往后数 3 个是 15，12 + 3 = 15。"),
        NJ("NG05-T2", "从 18 往左跳 4 格", "数字接龙倒着数：18 往前退 4 个是多少？请从 18 向左跳 4 格。",
           18, -4, "🐸", "从 18 往左数：17、16、15、14。", "向左跳一格数一个数，跳满 4 格。",
           diff=2, math_check="18-4=14", success="18 倒着接上 14 啦！", explanation="18 往前退 4 个是 14，18 - 4 = 14。"),
        S("NG05-T3", "接上 11", "数字接龙：9、10、?、12、13。问号里应该填哪个数字？",
          "fill-blanks", num_tokens([9, 10, 11, 12, 13, 14]),
          "10 的后面紧挨着 11。", "从 10 往后数一个数，就是 11。",
          math_check="10+1=11",
          slots=[slot("s1", fixed=9), slot("s2", fixed=10), slot("s3", expected=11), slot("s4", fixed=12), slot("s5", fixed=13)],
          success="接龙接上 11 啦！", explanation="每次多 1：9、10、11、12、13。"),
        C("NG05-T4", "倒着接龙", "数字接龙倒着数：17、16、?、14。问号里是几？",
          number_line_visual(12, 19, highlight=16),
          [opt("15", "15"), opt("13", "13", why="跳过了 15"), opt("18", "18", why="方向反了")],
          ["15"], "16 往前退 1 个就是 15。", "倒着数：17、16、15、14。",
          math_check="16-1=15", success="倒着数也接对啦！", explanation="16 往前退 1 个是 15。"),
        S("NG05-T5", "两个两个接龙", "数字接龙：11、13、15、?、19。每次多 2，问号里应该填几？",
          "fill-blanks", num_tokens([11, 13, 14, 15, 16, 17, 18, 19]),
          "15 再加 2 是 17。", "15 往右数两格：16、17。",
          diff=2, math_check="15+2=17", transfer=True,
          slots=[slot("s1", fixed=11), slot("s2", fixed=13), slot("s3", fixed=15), slot("s4", expected=17), slot("s5", fixed=19)],
          success="隔一个数接龙也完成啦！", explanation="这排数每次多 2，15 + 2 = 17。"),
    ]
)
add_lesson(
    "garden", 6, "神奇数字屋", "十几的组成",
    "花园深处有一座神奇数字屋，屋顶写着一个数，下面两扇门藏着它的组成。让我们进去看看。",
    "会用“10 加几等于十几”的方式表达 11—20 的组成，并能填写缺失的部分。",
    [
        C("NG06-T1", "数字屋 17", "数字屋屋顶写着 17，左边房间是 10，右边房间应该是几？",
          ten_bundles(1, 7),
          [opt("6", "6", why="少数了 1"), opt("7", "7"), opt("8", "8", why="多数了 1")],
          ["7"], "10 再加 7 就是 17。", "看单根小棒有几根，就是几个一。",
          math_check="10+7=17", success="右边房间是 7！", explanation="10 + 7 = 17，所以 17 是 1 个十和 7 个一。"),
        C("NG06-T2", "数字屋 16", "16 分成 10 和几？",
          part_whole(16, 10, "?", "16 的组成"),
          [opt("6", "6"), opt("7", "7", why="把 16 的个位看成了 7"), opt("5", "5", why="少数了 1")],
          ["6"], "16 的个位是 6。", "10 + 6 = 16。",
          math_check="10+6=16", success="对，16 = 10 + 6。", explanation="16 里面有 1 个十和 6 个一，10 + 6 = 16。"),
        C("NG06-T3", "数字屋 19", "19 = □ + 9，方框里应该是几？",
          part_whole(19, "?", 9, "19 的组成"),
          [opt("10", "10"), opt("9", "9", why="两个部分写反了"), opt("11", "11", why="算多了 1")],
          ["10"], "9 个一再添 1 个十就是 19。", "19 是 1 个十和 9 个一，十位部分就是 10。",
          diff=2, strategy="inverse", math_check="10+9=19", success="方框里是 10！", explanation="19 是 1 个十和 9 个一，所以 19 = 10 + 9。"),
        S("NG06-T4", "补全数字屋算式", "10 + 8 = 18，请把 8 放进问号格。",
          "fill-blanks", num_tokens([7, 8, 9, 10, 18]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "18 的个位是 8，所以是 10 + 8。", "18 去掉 10，剩下的就是 8。",
          diff=2, math_check="10+8=18",
          slots=[slot("s1", fixed=10), slot("s2", fixed="+"), slot("s3", expected=8), slot("s4", fixed="="), slot("s5", fixed=18)],
          success="数字屋算式补全啦！", explanation="10 + 8 = 18。"),
        CL("NG06-T5", "数字屋的门锁密码", "数字屋藏着一个小秘密：十位是 1，个位是 4，这个数是多少？请拨出密码打开门。",
           14, 2, "十位拨 1，个位拨 4，就是 14。", "1 个十和 4 个一合起来是 14。",
           diff=2, strategy="inverse", math_check="10+4=14", transfer=True,
           success="密码 14，数字屋的大门打开啦！", explanation="十位 1 表示 10，个位 4 表示 4，10 + 4 = 14。"),
    ]
)

# ============================================================
# 02 分合城堡 · 20 以内分与合
# ============================================================
add_lesson(
    "split", 1, "积木拆拆乐", "5—10 的组成分解",
    "分合城堡的积木塔倒啦！小熊要把积木分进红蓝两个盒子，看看一共有多少种不同的分法。",
    "通过反复动手拆分同一堆积木，体会“总数不变、两个部分可以变”，发现多种拆分方式。",
    [
        Q("NG07-T1", "把 7 块积木分进两个盒子", "一共有 7 块积木，请全部分进红盒子和蓝盒子（每盒至少 1 块），找出 2 种不同的分法并记录下来。",
          "decompose-discover", "🧱", "积木", 7,
          [bucket("red", "红盒子", "🔴"), bucket("blue", "蓝盒子", "🔵")],
          "先放 1 块到红盒子，剩下 6 块放蓝盒子；再试试红盒子多放 1 块。", "每找到一种分法就点“记录我的分法”，再移动积木找下一种。",
          required=2, forbid_zero=True, diff=1, strategy="decompose", math_check="7=1+6",
          success="你发现了 7 的不同分法！", explanation="7 可以分成 1 和 6、2 和 5、3 和 4 等，合起来都是 7。"),
        C("NG07-T2", "8 可以分成 5 和几", "8 块积木，红盒放 5 块，蓝盒应该放几块？",
          part_whole(8, 5, "?", "8 的分合"),
          [opt("3", "3 块"), opt("2", "2 块", why="少数了 1 块"), opt("4", "4 块", why="多数了 1 块")],
          ["3"], "从 5 接着数到 8：6、7、8，一共添了 3 个。", "8 - 5 = 3，或者 5 + 3 = 8。",
          math_check="5+3=8", success="对！8 可以分成 5 和 3。", explanation="5 和 3 合起来是 8，8 - 5 = 3。"),
        Q("NG07-T3", "把 8 块积木找出 3 种分法", "还是 8 块积木，请找出 3 种不同的分法并记录。",
          "decompose-discover", "🧱", "积木", 8,
          [bucket("red", "红盒子", "🔴"), bucket("blue", "蓝盒子", "🔵")],
          "试试 1 和 7、2 和 6、3 和 5，每换一种就记录一次。", "红盒子从 1 开始慢慢加 1，蓝盒子就会少 1。",
          required=3, forbid_zero=True, diff=2, strategy="decompose", math_check="8=3+5",
          success="8 的三种分法都找到了！", explanation="8 可以分成 1 和 7、2 和 6、3 和 5、4 和 4，总数一直是 8。"),
        C("NG07-T4", "9 可以分成 6 和几", "9 块积木分成两部分，一部分是 6 块，另一部分是几块？",
          part_whole(9, 6, "?", "9 的分合"),
          [opt("2", "2 块", why="少数了 1 块"), opt("3", "3 块"), opt("4", "4 块", why="多数了 1 块")],
          ["3"], "从 6 数到 9：7、8、9。", "6 + 3 = 9。",
          diff=2, strategy="inverse", math_check="6+3=9", success="没错，9 = 6 + 3。", explanation="9 可以分成 6 和 3，6 + 3 = 9。"),
        Q("NG07-T5", "把 10 块积木找出 3 种分法", "挑战一下：10 块积木分成两盒，找出 3 种不同的分法。",
          "decompose-discover", "🧱", "积木", 10,
          [bucket("red", "红盒子", "🔴"), bucket("blue", "蓝盒子", "🔵")],
          "试试 1 和 9、2 和 8、3 和 7，也可以找 5 和 5。", "每记录一种，就把红盒子的积木加 1 块。",
          required=3, forbid_zero=True, diff=2, strategy="decompose", math_check="10=5+5", transfer=True,
          success="10 的多种分法也难不倒你！", explanation="10 可以分成 1 和 9、2 和 8、3 和 7、4 和 6、5 和 5。"),
    ]
)
add_lesson(
    "split", 2, "小动物分房间", "按数量分配",
    "城堡里来了好多小动物，熊管家要把它们分进不同的房间，每个房间住几只都有要求。",
    "能按给定的两个或三个部分数量准确分配物品，巩固部分与整体的关系。",
    [
        Q("NG08-T1", "小兔住进两个房间", "8 只小兔要住进两个房间：大房间住 5 只，小房间住 3 只。请把 8 只小兔分好。",
          "distribute-exact", "🐰", "小兔", 8,
          [bucket("big", "大房间（5 只）", "🏠", 5), bucket("small", "小房间（3 只）", "🏠", 3)],
          "先往大房间放 5 只，剩下的 3 只放进小房间。", "放一只数一只，5 和 3 合起来正好是 8。",
          math_check="5+3=8", success="8 只小兔都住进房间啦！", explanation="5 只加 3 只是 8 只，5 + 3 = 8。"),
        Q("NG08-T2", "小熊住进三个房间", "10 只小熊要住进三个房间：4 只、3 只、3 只。请把 10 只小熊分好。",
          "distribute-exact", "🐻", "小熊", 10,
          [bucket("r1", "红房间（4 只）", "🏠", 4), bucket("r2", "黄房间（3 只）", "🏠", 3), bucket("r3", "蓝房间（3 只）", "🏠", 3)],
          "先分 4 只给红房间，再把剩下的 6 只分成 3 和 3。", "4 + 3 + 3 = 10。",
          diff=2, strategy="decompose", math_check="4+3+3=10", success="三个房间都住对啦！", explanation="4 + 3 + 3 = 10，10 只小熊刚好分完。"),
        C("NG08-T3", "红房间住 5 只，蓝房间住几只", "9 只小动物分住两个房间，红房间住 5 只，蓝房间住几只？",
          part_whole(9, 5, "?", "9 的分合"),
          [opt("4", "4 只"), opt("3", "3 只", why="少数了 1 只"), opt("5", "5 只", why="以为两个房间一样多")],
          ["4"], "9 - 5 = 4，或者从 5 接着数到 9。", "5 + 4 = 9。",
          math_check="5+4=9", success="蓝房间住 4 只！", explanation="9 可以分成 5 和 4，5 + 4 = 9。"),
        Q("NG08-T4", "小鸭住进两个房间", "12 只小鸭要住进两个房间：大房间 7 只，小房间 5 只。请把 12 只小鸭分好。",
          "distribute-exact", "🐤", "小鸭", 12,
          [bucket("big", "大房间（7 只）", "🏠", 7), bucket("small", "小房间（5 只）", "🏠", 5)],
          "先放 7 只进大房间，剩下的 5 只进小房间。", "7 + 5 = 12。",
          diff=2, math_check="7+5=12", success="12 只小鸭都找到房间啦！", explanation="7 只和 5 只合起来是 12 只，7 + 5 = 12。"),
        Q("NG08-T5", "15 只小兔住进三个房间", "15 只小兔要分进三个房间：6 只、5 只、4 只。请全部分好。",
          "distribute-exact", "🐰", "小兔", 15,
          [bucket("r1", "一号房（6 只）", "🏠", 6), bucket("r2", "二号房（5 只）", "🏠", 5), bucket("r3", "三号房（4 只）", "🏠", 4)],
          "先分 6 只到一号房，再分 5 只到二号房，剩下 4 只给三号房。", "6 + 5 + 4 = 15。",
          diff=3, strategy="decompose", math_check="6+5+4=15", transfer=True,
          success="三个房间分得刚刚好！", explanation="6 + 5 + 4 = 15，15 只小兔全部住下。"),
    ]
)
add_lesson(
    "split", 3, "双宝箱", "11—20 的拆分",
    "城堡大厅里有两只宝箱，里面装着亮闪闪的宝石。两只宝箱的宝石合起来，正好是屋顶上的数。",
    "理解 11—20 的数的组成，能把十几拆成两个部分，并判断多种分法是否正确。",
    [
        C("NG09-T1", "11 颗宝石分两箱", "11 颗宝石装进两只宝箱，左边箱子里有 6 颗，右边箱子里有几颗？",
          part_whole(11, 6, "?"),
          [opt("5", "5 颗"), opt("4", "4 颗", why="少数了 1 颗"), opt("6", "6 颗", why="以为两箱一样多")],
          ["5"], "11 - 6 = 5，从 6 接着数到 11 还要 5 个。", "6 + 5 = 11。",
          math_check="6+5=11", success="右边宝箱里有 5 颗宝石！", explanation="11 可以分成 6 和 5，6 + 5 = 11。"),
        Q("NG09-T2", "把 11 颗宝石找出 2 种分法", "请把 11 颗宝石分进两只宝箱（每箱至少有 1 颗），找出并记录 2 种不同的分法。",
          "decompose-discover", "💎", "宝石", 11,
          [bucket("left", "左宝箱", "🎁"), bucket("right", "右宝箱", "🎁")],
          "先试试 5 颗和 6 颗，再把左箱加 1 颗变成 6 和 5。", "两只宝箱里的宝石合起来一直是 11。",
          required=2, forbid_zero=True, diff=2, strategy="decompose", math_check="11=5+6",
          success="11 的不同分法找到啦！", explanation="11 可以分成 5 和 6、4 和 7、3 和 8 等，合起来都是 11。"),
        Q("NG09-T3", "13 颗宝石装两箱", "13 颗宝石要装进两只宝箱：左箱 7 颗，右箱 6 颗。请把宝石分好。",
          "distribute-exact", "💎", "宝石", 13,
          [bucket("left", "左宝箱（7 颗）", "🎁", 7), bucket("right", "右宝箱（6 颗）", "🎁", 6)],
          "先往左箱放 7 颗，剩下 6 颗放进右箱。", "7 + 6 = 13。",
          diff=2, math_check="7+6=13", success="13 颗宝石闪闪发光地分好啦！", explanation="7 + 6 = 13，两只宝箱的宝石合起来是 13。"),
        C("NG09-T4", "14 颗宝石分两箱", "14 颗宝石，一箱装 8 颗，另一箱装几颗？",
          part_whole(14, 8, "?"),
          [opt("6", "6 颗"), opt("5", "5 颗", why="少数了 1 颗"), opt("7", "7 颗", why="多数了 1 颗")],
          ["6"], "从 8 数到 14：9、10、11、12、13、14，一共 6 个。", "8 + 6 = 14。",
          diff=2, strategy="inverse", math_check="8+6=14", success="另一箱有 6 颗！", explanation="14 - 8 = 6，所以另一箱装 6 颗。"),
        C("NG09-T5", "哪些分法合起来是 15", "15 颗宝石分成两箱（每箱至少有 1 颗），下面哪些分法是对的？",
          clue_cards(["两只宝箱的宝石合起来是 15 颗", "每只宝箱至少有 1 颗"]),
          [opt("a", "7 颗和 8 颗"), opt("b", "9 颗和 6 颗"), opt("c", "10 颗和 5 颗"), opt("d", "8 颗和 8 颗", why="8+8=16，超过 15")],
          ["a", "b", "c"], "把每组的两个数加起来，看看是不是 15。", "7+8=15，9+6=15，10+5=15；8+8=16 不对。",
          diff=2, strategy="decompose", math_check="15=7+8", transfer=True,
          multi_note="只要两个数合起来是 15，就是正确的分法。",
          success="你找到了 15 的多种分法！", explanation="15 可以分成 7 和 8、9 和 6、10 和 5，它们的和都是 15。"),
    ]
)
add_lesson(
    "split", 4, "神奇数字墙", "分合与缺数",
    "城堡里有一面神奇数字墙，每一块砖都藏着分合的小秘密。墙上有几块砖掉了，请你补上。",
    "在数字墙中观察分合关系，能求出缺失的部分，并用算式表达。",
    [
        S("NG10-T1", "补好数字墙", "数字墙每一行都从左到右多 1。请把问号砖块填上正确的数字。",
          "matrix-fill", num_tokens([11, 12, 13, 14, 15]),
          "第一行 11、12、13；第二行比第一行多 1。", "横着看，每往右一格就多 1。",
          diff=2, strategy="decompose", math_check="12+1=13",
          gridRows=3, gridCols=3, rowHeaders=["第1行", "第2行", "第3行"], colHeaders=["第1列", "第2列", "第3列"],
          matrixCells=[
              {"r": 0, "c": 0, "fixedTokenId": "11"}, {"r": 0, "c": 1, "fixedTokenId": "12"}, {"r": 0, "c": 2, "expectedTokenIds": ["13"]},
              {"r": 1, "c": 0, "fixedTokenId": "12"}, {"r": 1, "c": 1, "expectedTokenIds": ["13"]}, {"r": 1, "c": 2, "fixedTokenId": "14"},
              {"r": 2, "c": 0, "fixedTokenId": "13"}, {"r": 2, "c": 1, "fixedTokenId": "14"}, {"r": 2, "c": 2, "expectedTokenIds": ["15"]},
          ],
          success="数字墙补得整整齐齐！", explanation="每行每列都每次多 1：11、12、13；12、13、14；13、14、15。"),
        C("NG10-T2", "12 分成几和 7", "数字墙上写着 12 = □ + 7，方框里应该是几？",
          part_whole(12, "?", 7),
          [opt("4", "4", why="少数了 1"), opt("5", "5"), opt("6", "6", why="多数了 1")],
          ["5"], "从 7 数到 12，还要数 5 个数。", "5 + 7 = 12。",
          math_check="5+7=12", success="方框里是 5！", explanation="12 可以分成 5 和 7，5 + 7 = 12。"),
        S("NG10-T3", "补全 15 的分合算式", "数字墙上的算式：15 = 9 + ?，请把问号填上。",
          "fill-blanks", num_tokens([5, 6, 7, 8, 9, 15]) + [token("=", "=", "="), token("+", "+", "➕")],
          "从 9 数到 15：10、11、12、13、14、15，一共 6 个。", "15 - 9 = 6。",
          diff=2, strategy="inverse", math_check="9+6=15",
          slots=[slot("s1", fixed=15), slot("s2", fixed="="), slot("s3", fixed=9), slot("s4", fixed="+"), slot("s5", expected=6)],
          success="算式补全啦：15 = 9 + 6！", explanation="9 + 6 = 15，所以 15 = 9 + 6。"),
        C("NG10-T4", "17 分成 8 和几", "17 = 8 + □，方框里应该填几？",
          part_whole(17, 8, "?"),
          [opt("8", "8", why="以为两半一样"), opt("9", "9"), opt("10", "10", why="多数了 1")],
          ["9"], "从 8 接着数到 17：9、10、11、12、13、14、15、16、17，一共 9 个。", "8 + 9 = 17。",
          diff=2, strategy="inverse", math_check="8+9=17", success="对！17 = 8 + 9。", explanation="17 - 8 = 9，所以 17 = 8 + 9。"),
        CL("NG10-T5", "数字墙的密码", "数字墙上写着：18 分成 10 和几？请拨出这个数打开墙门。",
           8, 1, "18 是 1 个十和 8 个一，去掉 10 还剩 8。", "10 + 8 = 18。",
           diff=2, strategy="inverse", math_check="10+8=18", transfer=True,
           success="密码 8，数字墙门打开啦！", explanation="18 = 10 + 8，所以 18 分成 10 和 8。"),
    ]
)
add_lesson(
    "split", 5, "分合大挑战", "综合拆分",
    "分合城堡的最终挑战来啦！宝箱、房间和数字墙的题目混在一起，看看你能不能灵活拆分。",
    "综合运用分合知识解决 11—18 的拆分与缺数问题，能判断多种拆分是否正确。",
    [
        C("NG11-T1", "13 分成 7 和几", "13 可以分成 7 和几？",
          part_whole(13, 7, "?"),
          [opt("5", "5", why="少数了 1"), opt("6", "6"), opt("7", "7", why="多数了 1")],
          ["6"], "13 - 7 = 6，从 7 数到 13 要 6 步。", "7 + 6 = 13。",
          math_check="7+6=13", success="对，13 = 7 + 6！", explanation="13 可以分成 7 和 6，7 + 6 = 13。"),
        Q("NG11-T2", "把 12 颗宝石找出 2 种分法", "把 12 颗宝石分进两个宝箱（每箱至少有 1 颗），找出 2 种不同的分法并记录。",
          "decompose-discover", "💎", "宝石", 12,
          [bucket("left", "左宝箱", "🎁"), bucket("right", "右宝箱", "🎁")],
          "试试 6 和 6，再移动一颗变成 7 和 5。", "每移动 1 颗，两边就变成新的分法。",
          required=2, forbid_zero=True, diff=2, strategy="decompose", math_check="12=6+6",
          success="12 的两种分法记录下来啦！", explanation="12 可以分成 6 和 6、7 和 5、8 和 4 等，合起来都是 12。"),
        C("NG11-T3", "哪些数合起来是 16", "下面哪几组数合起来等于 16？",
          clue_cards(["把每组两个数相加", "目标是 16"]),
          [opt("a", "7 和 9"), opt("b", "8 和 8"), opt("c", "6 和 9", why="6+9=15"), opt("d", "10 和 6")],
          ["a", "b", "d"], "分别算一算：7+9=16，8+8=16，6+9=15，10+6=16。", "先算个位再加十位。",
          diff=2, strategy="decompose", math_check="16=8+8",
          multi_note="一共有 3 组正确的，只要合起来是 16 都算对。",
          success="三组正确的你全找到啦！", explanation="7 + 9 = 16，8 + 8 = 16，10 + 6 = 16；6 + 9 = 15 不对。"),
        CL("NG11-T4", "14 分成 9 和几", "密码锁提示：14 分成 9 和几？",
           5, 1, "从 9 接着数到 14：10、11、12、13、14，一共 5 个。", "9 + 5 = 14。",
           diff=2, strategy="inverse", math_check="9+5=14",
           success="密码 5，分合宝库打开啦！", explanation="14 - 9 = 5，所以 14 分成 9 和 5。"),
        C("NG11-T5", "哪些分法合起来是 17", "17 分成两个部分（每部分至少 1），下面哪些分法正确？",
          part_whole(17, "?", "?"),
          [opt("a", "8 和 9"), opt("b", "10 和 7"), opt("c", "9 和 9", why="9+9=18"), opt("d", "12 和 5")],
          ["a", "b", "d"], "8+9=17，10+7=17，12+5=17；9+9=18 多了 1。", "把每组两个数相加，看看等不等于 17。",
          diff=3, strategy="decompose", math_check="17=8+9", transfer=True,
          multi_note="同一道题有多种拆分，只要合起来是 17 就对。",
          success="17 的多种分法你都会判断啦！", explanation="8 + 9 = 17，10 + 7 = 17，12 + 5 = 17；9 + 9 = 18。"),
    ]
)
add_lesson(
    "split", 6, "数字密码门", "缺数密码",
    "城堡最里面有一扇数字密码门，只有补对分合算式里缺少的数，才能把门打开。",
    "能根据分合关系求出缺失的数（加数或部分），并用密码锁验证答案。",
    [
        CL("NG12-T1", "第一道门锁", "密码门第一道题：8 + ? = 12，问号里的数是几？",
           4, 1, "从 8 接着数到 12：9、10、11、12，一共 4 个。", "8 + 4 = 12。",
           math_check="8+4=12", success="第一道门开啦！", explanation="12 - 8 = 4，所以 8 + 4 = 12。"),
        CL("NG12-T2", "第二道门锁", "密码门第二道题：15 = 7 + ?，问号里是几？",
           8, 1, "从 7 数到 15，还要数 8 个数。", "7 + 8 = 15。",
           diff=2, strategy="inverse", math_check="7+8=15",
           success="第二道门也开啦！", explanation="15 - 7 = 8，所以 15 = 7 + 8。"),
        C("NG12-T3", "第三道门的选择", "密码格：9 + ? = 16，问号里应该填几？",
          part_whole(16, 9, "?"),
          [opt("6", "6", why="少数了 1"), opt("7", "7"), opt("8", "8", why="多数了 1")],
          ["7"], "从 9 数到 16：10、11、12、13、14、15、16，一共 7 个。", "9 + 7 = 16。",
          diff=2, strategy="inverse", math_check="9+7=16", success="选对啦，9 + 7 = 16！", explanation="16 - 9 = 7，所以 9 + 7 = 16。"),
        S("NG12-T4", "补全第四道门锁算式", "6 + ? = 13，把缺少的数字放进问号格。",
          "fill-blanks", num_tokens([5, 6, 7, 8, 13]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "从 6 接着数到 13，还要数 7 个数。", "6 + 7 = 13。",
          diff=2, strategy="inverse", math_check="6+7=13",
          slots=[slot("s1", fixed=6), slot("s2", fixed="+"), slot("s3", expected=7), slot("s4", fixed="="), slot("s5", fixed=13)],
          success="第四道门锁算式补全啦！", explanation="13 - 6 = 7，所以 6 + 7 = 13。"),
        CL("NG12-T5", "最后的门锁密码", "两个数合起来是 18，其中一个是 9，另一个是几？",
           9, 1, "9 再添 9 就是 18，两个部分一样大。", "9 + 9 = 18。",
           diff=2, strategy="inverse", math_check="9+9=18", transfer=True,
           success="密码 9，数字城堡的大门为你打开啦！", explanation="18 - 9 = 9，所以另一个数是 9。"),
    ]
)

# ============================================================
# 03 加法乐园 · 20 以内加法
# ============================================================
add_lesson(
    "add", 1, "水果合体", "合起来求总数",
    "加法乐园的水果摊开张啦！两盘水果合在一起，就能数出一共有多少个。",
    "理解加法就是“合起来”，能看图计算 10 以内及 20 以内不进位加法。",
    [
        C("NG13-T1", "两盘苹果合起来", "左边盘子有 5 个苹果，右边盘子有 4 个苹果，合起来一共有几个？",
          apple_groups(5, 4),
          [opt("8", "8 个", why="少数了 1 个"), opt("9", "9 个"), opt("10", "10 个", why="多数了 1 个")],
          ["9"], "先数左边 5 个，再接着数右边：6、7、8、9。", "5 + 4 = 9。",
          math_check="5+4=9", success="5 个和 4 个合起来是 9 个！", explanation="把两盘苹果合起来，5 + 4 = 9。"),
        C("NG13-T2", "8 个和 6 个合起来", "左边有 8 个苹果，右边有 6 个苹果，一共有多少个？",
          apple_groups(8, 6),
          [opt("13", "13 个", why="少数了 1 个"), opt("14", "14 个"), opt("15", "15 个", why="多数了 1 个")],
          ["14"], "把 6 拆成 2 和 4，8 + 2 = 10，10 + 4 = 14。", "先凑成 10，再加剩下的 4。",
          diff=2, strategy="make-ten", math_check="8+6=14", success="一共 14 个苹果！", explanation="8 + 6 = 8 + 2 + 4 = 10 + 4 = 14。"),
        Q("NG13-T3", "橘子合进大盘子", "大盘子里有 7 个橘子，又放进 5 个橘子。请点“＋”把橘子总数变成 12 个。",
          "adjust-count", "🍊", "橘子", 18, [bucket("plate", "大盘子（目标 12 个）", "🍽️", 12)],
          "7 个再添 5 个：8、9、10、11、12。", "从 7 开始接着数 5 个数。",
          initial=7, target=12, diff=2, strategy="direct-count", math_check="7+5=12",
          success="7 个加 5 个就是 12 个！", explanation="原来 7 个，又添 5 个，7 + 5 = 12。"),
        C("NG13-T4", "十格阵里的 9 和 3", "十格阵里先放了 9 个红点，又放了 3 个蓝点，一共有几个点？",
          ten_frame(9, 3),
          [opt("11", "11 个", why="少数了 1 个"), opt("12", "12 个"), opt("13", "13 个", why="多数了 1 个")],
          ["12"], "9 再添 1 个就满 10，还剩 2 个，10 + 2 = 12。", "把 3 拆成 1 和 2，先给 9 凑十。",
          diff=2, strategy="make-ten", math_check="9+3=12", success="9 + 3 = 12，凑十真好用！", explanation="9 + 3 = 9 + 1 + 2 = 10 + 2 = 12。"),
        C("NG13-T5", "上午摘 7 筐下午摘 6 筐", "果园上午摘了 7 筐苹果，下午摘了 6 筐苹果，一天一共摘了几筐？",
          apple_groups(7, 6),
          [opt("12", "12 筐", why="少数了 1 筐"), opt("13", "13 筐"), opt("14", "14 筐", why="多数了 1 筐")],
          ["13"], "把 6 拆成 3 和 3，7 + 3 = 10，10 + 3 = 13。", "先凑十，再加剩下的部分。",
          diff=2, strategy="make-ten", math_check="7+6=13", transfer=True,
          success="一天一共摘了 13 筐！", explanation="7 + 6 = 7 + 3 + 3 = 10 + 3 = 13。"),
    ]
)
add_lesson(
    "add", 2, "小兔摘萝卜", "接着数与大数加小数",
    "小兔提着篮子在菜园摘萝卜，篮子里已经有了一些，地里还有一片，看看一共能摘多少根。",
    "会用“接着数”和“凑十”计算 9+4、8+5 等 20 以内进位加法。",
    [
        Q("NG14-T1", "篮里 8 根再摘 5 根", "篮子里已经有 8 根萝卜，小兔又摘了 5 根。请把总数变成 13 根。",
          "adjust-count", "🥕", "萝卜", 18, [bucket("basket", "萝卜篮（目标 13 根）", "🧺", 13)],
          "8 根再添 5 根：9、10、11、12、13。", "从 8 接着数 5 个数。",
          initial=8, target=13, diff=2, strategy="make-ten", math_check="8+5=13",
          success="8 + 5 = 13，小兔摘到 13 根萝卜！", explanation="篮里 8 根，又摘 5 根，8 + 5 = 13。"),
        NJ("NG14-T2", "从 6 往右跳 4 格", "小兔从 6 号地出发，向前跳 4 格去拔萝卜，会跳到几号地？",
           6, 4, "🐰", "从 6 往右一格一格跳：7、8、9、10。", "跳 1 格数 1 个数。",
           math_check="6+4=10", success="小兔跳到了 10 号地！", explanation="从 6 往右跳 4 格，6 + 4 = 10。"),
        C("NG14-T3", "9 根萝卜再添几根是 15 根", "小兔想要 15 根萝卜，篮子里已经有 9 根，还要再拔几根？",
          part_whole(15, 9, "?"),
          [opt("5", "5 根", why="少数了 1 根"), opt("6", "6 根"), opt("7", "7 根", why="多数了 1 根")],
          ["6"], "9 再添 1 根满 10，还要再添 5 根才到 15。", "15 - 9 = 6。",
          diff=2, strategy="inverse", math_check="9+6=15", success="还要拔 6 根！", explanation="9 + 6 = 15，所以还要再拔 6 根。"),
        Q("NG14-T4", "9 根再摘 8 根", "篮子里有 9 根萝卜，小兔又摘了 8 根。请把总数变成 17 根。",
          "adjust-count", "🥕", "萝卜", 20, [bucket("basket", "萝卜篮（目标 17 根）", "🧺", 17)],
          "9 先添 1 根到 10，再添 7 根到 17，一共添 8 根。", "9 + 8 = 17。",
          initial=9, target=17, diff=2, strategy="make-ten", math_check="9+8=17",
          success="一共 17 根萝卜！", explanation="9 + 8 = 9 + 1 + 7 = 10 + 7 = 17。"),
        NJ("NG14-T5", "从 7 往右跳 8 格", "小兔从 7 号地出发，向前跳 8 格，会到几号地？",
           7, 8, "🐰", "从 7 先跳到 10 用了 3 格，再跳 5 格到 15。", "7 + 3 = 10，还剩 5 格，10 + 5 = 15。",
           diff=2, strategy="make-ten", math_check="7+8=15", transfer=True,
           success="小兔跳到了 15 号地！", explanation="7 + 8 = 7 + 3 + 5 = 10 + 5 = 15。"),
    ]
)
add_lesson(
    "add", 3, "火车装货", "装货加法与缺加数",
    "呜——加法小火车进站啦！车头要装上水果和货物，每节车厢都要算对数量才能出发。",
    "练习 20 以内进位加法，并能补全加法算式中的缺失加数。",
    [
        S("NG15-T1", "第一节车厢缺数字", "第一节车厢算式：4 + ? = 11，请把正确的数字积木放进去。",
          "fill-blanks", num_tokens([4, 5, 6, 7, 8, 11]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "从 4 接着数到 11：5、6、7、8、9、10、11，一共 7 个。", "11 - 4 = 7。",
          diff=2, strategy="inverse", math_check="4+7=11",
          slots=[slot("s1", fixed=4), slot("s2", fixed="+"), slot("s3", expected=7), slot("s4", fixed="="), slot("s5", fixed=11)],
          success="第一节车厢装满啦！", explanation="4 + 7 = 11。"),
        C("NG15-T2", "两节车厢货物合起来", "第一节车厢装了 8 箱货物，第二节又装了 7 箱，一共装了几箱？",
          apple_groups(8, 7, "📦"),
          [opt("14", "14 箱", why="少数了 1 箱"), opt("15", "15 箱"), opt("16", "16 箱", why="多数了 1 箱")],
          ["15"], "8 再添 2 箱满 10，7 拆成 2 和 5，10 + 5 = 15。", "先凑十，再加剩下的 5。",
          diff=2, strategy="make-ten", math_check="8+7=15", success="一共装了 15 箱！", explanation="8 + 7 = 8 + 2 + 5 = 10 + 5 = 15。"),
        Q("NG15-T3", "把 12 箱货物装上两节车厢", "一共 12 箱货物，要装进两节车厢：前车厢 7 箱，后车厢 5 箱。请分好。",
          "distribute-exact", "📦", "箱子", 12,
          [bucket("front", "前车厢（7 箱）", "🚃", 7), bucket("back", "后车厢（5 箱）", "🚃", 5)],
          "先装 7 箱到前车厢，剩下的 5 箱给后车厢。", "7 + 5 = 12。",
          diff=2, strategy="decompose", math_check="7+5=12",
          success="两节车厢都装好啦！", explanation="7 + 5 = 12，12 箱货物正好装完。"),
        S("NG15-T4", "第二节车厢缺数字", "第二节车厢算式：9 + ? = 16，问号里填几？",
          "fill-blanks", num_tokens([6, 7, 8, 9, 16]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "9 还差 1 到 10，10 再加 6 到 16，所以一共添 7。", "16 - 9 = 7。",
          diff=2, strategy="inverse", math_check="9+7=16",
          slots=[slot("s1", fixed=9), slot("s2", fixed="+"), slot("s3", expected=7), slot("s4", fixed="="), slot("s5", fixed=16)],
          success="第二节车厢也装满啦！", explanation="9 + 7 = 16。"),
        CL("NG15-T5", "火车总节数", "火车一共 17 节，前面有 8 节，后面还有几节？",
           9, 1, "从 8 数到 17：9、10、11、12、13、14、15、16、17，一共 9 节。", "8 + 9 = 17。",
           diff=2, strategy="inverse", math_check="8+9=17", transfer=True,
           success="密码 9，火车出发啦！", explanation="17 - 8 = 9，所以后面还有 9 节车厢。"),
    ]
)
add_lesson(
    "add", 4, "数字跳跳乐", "数轴上的加法",
    "加法乐园里有一条数字小路，小青蛙和小兔喜欢在数轴上一格一格往前跳。",
    "在数轴上体验加法“向右跳”，理解起点、跳的格数与落点之间的关系。",
    [
        NJ("NG16-T1", "从 5 往右跳 6 格", "小青蛙从 5 出发，向右跳 6 格，会落在哪个数上？",
           5, 6, "🐸", "从 5 开始向右跳：6、7、8、9、10、11。", "一格一格数，跳满 6 格。",
           math_check="5+6=11", success="小青蛙落在了 11！", explanation="从 5 向右跳 6 格，5 + 6 = 11。"),
        NJ("NG16-T2", "从 9 往右跳 4 格", "小兔从 9 出发，向右跳 4 格，会到几？",
           9, 4, "🐰", "9、10、11、12、13，跳 4 格到 13。", "先跳 1 格到 10，再跳 3 格到 13。",
           math_check="9+4=13", success="小兔跳到了 13！", explanation="从 9 向右跳 4 格，9 + 4 = 13。"),
        C("NG16-T3", "数轴跳 7 格", "小青蛙从 8 出发，向右跳 7 格。它落到的数是几？",
          number_line_visual(0, 20, jumpFrom=8, jumpSteps=7, hideTarget=True),
          [opt("14", "14", why="少跳了 1 格"), opt("15", "15"), opt("16", "16", why="多跳了 1 格")],
          ["15"], "从 8 向右跳 7 格：先到 10 跳 2 格，再跳 5 格到 15。", "8 + 2 = 10，还剩 5 格，10 + 5 = 15。",
          diff=2, strategy="make-ten", math_check="8+7=15", success="落点是 15！", explanation="8 + 7 = 8 + 2 + 5 = 10 + 5 = 15。"),
        NJ("NG16-T4", "从 11 往右跳 5 格", "小青蛙从 11 出发，向右跳 5 格，会落在几？",
           11, 5, "🐸", "11 往右数 5 个：12、13、14、15、16。", "一格一格跳并数出来。",
           diff=2, math_check="11+5=16", success="小青蛙跳到了 16！", explanation="11 + 5 = 16。"),
        NJ("NG16-T5", "从 7 往右跳 7 格", "小兔从 7 出发，向右跳 7 格，会到几？",
           7, 7, "🐰", "7 再跳 3 格到 10，还剩 4 格，10 + 4 = 14。", "把 7 拆成 3 和 4，凑十更好跳。",
           diff=2, strategy="make-ten", math_check="7+7=14", transfer=True,
           success="小兔跳到了 14！", explanation="7 + 7 = 7 + 3 + 4 = 10 + 4 = 14。"),
    ]
)
add_lesson(
    "add", 5, "宝藏加法", "加法与多答案",
    "传说加法乐园深处藏着两个宝箱，只有算对宝石总数、找出所有正确算式，才能拿到宝藏。",
    "能熟练计算 20 以内进位加法，并能从多个算式中找出结果正确的选项。",
    [
        C("NG17-T1", "两个宝箱的宝石", "A 宝箱有 6 颗宝石，B 宝箱有 7 颗宝石，合起来一共几颗？",
          apple_groups(6, 7, "💎"),
          [opt("12", "12 颗", why="少数了 1 颗"), opt("13", "13 颗"), opt("14", "14 颗", why="多数了 1 颗")],
          ["13"], "6 再添 4 颗到 10，7 拆成 4 和 3，10 + 3 = 13。", "先凑十，再加剩下的 3。",
          diff=2, strategy="make-ten", math_check="6+7=13", success="一共 13 颗宝石！", explanation="6 + 7 = 6 + 4 + 3 = 10 + 3 = 13。"),
        CL("NG17-T2", "解锁宝藏箱", "宝箱密码是 8 + 5 的结果，请拨出密码。",
           13, 2, "8 还差 2 到 10，从 5 里拿 2，还剩 3，10 + 3 = 13。", "先凑十，再加剩下的数。",
           visual=apple_groups(8, 5), diff=2, strategy="make-ten", math_check="8+5=13",
           success="密码 13，宝藏箱打开啦！", explanation="8 + 5 = 8 + 2 + 3 = 10 + 3 = 13。"),
        C("NG17-T3", "哪些算式结果是 14", "下面哪些算式的结果等于 14？",
          clue_cards(["逐个算一算", "找结果等于 14 的算式"]),
          [opt("a", "8 + 6"), opt("b", "9 + 5"), opt("c", "7 + 6", why="7+6=13"), opt("d", "10 + 4")],
          ["a", "b", "d"], "8+6=14，9+5=14，10+4=14；7+6=13。", "每个算式都可以用凑十法算一算。",
          diff=2, strategy="make-ten", math_check="8+6=14",
          multi_note="只要结果等于 14，就是正确的算式。",
          success="三个得数是 14 的算式全找到啦！", explanation="8 + 6 = 14，9 + 5 = 14，10 + 4 = 14；7 + 6 = 13。"),
        S("NG17-T4", "补全寻宝算式", "7 + ? = 12，把缺少的宝石数字放进问号格。",
          "fill-blanks", num_tokens([4, 5, 6, 7, 12]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "7 再添 3 到 10，还要再添 2 到 12，一共添 5。", "12 - 7 = 5。",
          diff=2, strategy="inverse", math_check="7+5=12",
          slots=[slot("s1", fixed=7), slot("s2", fixed="+"), slot("s3", expected=5), slot("s4", fixed="="), slot("s5", fixed=12)],
          success="寻宝算式补全啦！", explanation="7 + 5 = 12。"),
        CL("NG17-T5", "最后一把钥匙", "宝箱里原来有 9 颗宝石，又放进 6 颗，一共几颗？",
           15, 2, "9 再添 1 颗到 10，6 拆成 1 和 5，10 + 5 = 15。", "先凑十，再加剩下的 5。",
           diff=3, strategy="make-ten", math_check="9+6=15", transfer=True,
           success="密码 15，宝藏全部解锁！", explanation="9 + 6 = 9 + 1 + 5 = 10 + 5 = 15。"),
    ]
)
add_lesson(
    "add", 6, "加法大冒险", "20 以内进位加法综合",
    "最后一关，加法乐园的大门为勇敢的你打开：水果、车厢、萝卜和数轴全都来帮忙。",
    "综合运用凑十、接着数和数轴计算 20 以内进位加法，并能判断多个正确结果。",
    [
        C("NG18-T1", "6 + 7 等于几", "算一算：6 + 7 = ?",
          ten_frame(6, 7),
          [opt("12", "12", why="少数了 1"), opt("13", "13"), opt("14", "14", why="多数了 1")],
          ["13"], "把 7 拆成 4 和 3，6 + 4 = 10，10 + 3 = 13。", "先凑十，再加剩下的 3。",
          diff=2, strategy="make-ten", math_check="6+7=13", success="6 + 7 = 13！", explanation="6 + 7 = 6 + 4 + 3 = 10 + 3 = 13。"),
        NJ("NG18-T2", "8 加 9 跳一跳", "小青蛙从 8 出发，向右跳 9 格，会落在哪里？",
           8, 9, "🐸", "8 先跳 2 格到 10，还剩 7 格，10 + 7 = 17。", "把 9 拆成 2 和 7，先凑十。",
           diff=3, strategy="make-ten", math_check="8+9=17", success="落在了 17！", explanation="8 + 9 = 8 + 2 + 7 = 10 + 7 = 17。"),
        Q("NG18-T3", "把金币添到 16 个", "宝箱里现在有 7 枚金币，再放进 9 枚。请把金币总数变成 16 个。",
          "adjust-count", "🪙", "金币", 20, [bucket("box", "宝箱（目标 16 个）", "🎁", 16)],
          "7 先添 3 枚到 10，再添 6 枚到 16，一共添 9 枚。", "7 + 9 = 16。",
          initial=7, target=16, diff=2, strategy="make-ten", math_check="7+9=16",
          success="7 + 9 = 16，金币装满宝箱！", explanation="7 + 9 = 7 + 3 + 6 = 10 + 6 = 16。"),
        C("NG18-T4", "9 + 8 等于几", "算一算：9 + 8 = ?",
          ten_frame(9, 8),
          [opt("16", "16", why="少数了 1"), opt("17", "17"), opt("18", "18", why="多数了 1")],
          ["17"], "9 再添 1 到 10，8 拆成 1 和 7，10 + 7 = 17。", "凑十后别忘了加上剩下的 7。",
          diff=2, strategy="make-ten", math_check="9+8=17", success="9 + 8 = 17！", explanation="9 + 8 = 9 + 1 + 7 = 10 + 7 = 17。"),
        C("NG18-T5", "结果等于 18 的算式", "下面哪些算式的结果等于 18？",
          clue_cards(["先把数凑成 10", "再算最后的结果"]),
          [opt("a", "9 + 9"), opt("b", "8 + 10"), opt("c", "7 + 10", why="7+10=17"), opt("d", "10 + 8")],
          ["a", "b", "d"], "9+9=18，8+10=18，10+8=18；7+10=17。", "9+9 可以想成 9+1+8=18。",
          diff=3, strategy="make-ten", math_check="9+9=18", transfer=True,
          multi_note="得数一样，算式可以长得不一样，只要结果等于 18 就对。",
          success="加法大冒险通关！你找到了所有得数为 18 的算式！", explanation="9 + 9 = 18，8 + 10 = 18，10 + 8 = 18；7 + 10 = 17。"),
    ]
)

# ============================================================
# 04 减法海湾 · 20 以内减法
# ============================================================
add_lesson(
    "sub", 1, "糖果消失术", "拿走与剩余",
    "减法海湾的糖果罐里装着好多糖果，小动物们拿走一些后，还剩多少呢？",
    "通过拿走实物理解减法的含义，能计算 10—15 的减法并说出“剩下的部分”。",
    [
        Q("NG19-T1", "9 颗糖吃掉 3 颗", "盘子里有 9 颗糖，小动物吃掉了 3 颗。请点“－”拿走，让盘子里剩下 6 颗。",
          "adjust-count", "🍬", "糖果", 9, [bucket("plate", "盘子（剩 6 颗）", "🍽️", 6)],
          "从 9 颗里拿走 3 颗：8、7、6，还剩 6 颗。", "拿一颗数一颗，看看剩几颗。",
          initial=9, target=6, diff=1, strategy="direct-count", math_check="9-3=6",
          success="9 - 3 = 6，还剩 6 颗糖！", explanation="原来 9 颗，拿走 3 颗，9 - 3 = 6。"),
        C("NG19-T2", "10 颗糖吃了 4 颗", "有 10 颗糖，吃掉 4 颗，还剩几颗？",
          emoji_row(["🍬"] * 10, 5),
          [opt("5", "5 颗", why="少数了 1 颗"), opt("6", "6 颗"), opt("7", "7 颗", why="多数了 1 颗")],
          ["6"], "从 10 颗里一颗一颗拿走 4 颗：9、8、7、6。", "10 - 4 = 6。",
          math_check="10-4=6", success="还剩 6 颗！", explanation="10 颗拿走 4 颗，10 - 4 = 6。"),
        Q("NG19-T3", "13 颗糖拿走 5 颗", "盘子里有 13 颗糖，分给朋友 5 颗。请让盘子里剩下 8 颗。",
          "adjust-count", "🍬", "糖果", 13, [bucket("plate", "盘子（剩 8 颗）", "🍽️", 8)],
          "13 先拿走 3 颗到 10，再拿走 2 颗到 8，一共拿走 5 颗。", "一颗一颗拿走，数到 8 为止。",
          initial=13, target=8, diff=2, strategy="decompose", math_check="13-5=8",
          success="13 - 5 = 8，还剩 8 颗！", explanation="13 颗拿走 5 颗，13 - 5 = 8。"),
        C("NG19-T4", "15 颗糖送出 6 颗", "15 颗糖送给朋友 6 颗，还剩几颗？",
          part_whole(15, 6, "?"),
          [opt("8", "8 颗", why="少数了 1 颗"), opt("9", "9 颗"), opt("10", "10 颗", why="多数了 1 颗")],
          ["9"], "15 - 5 = 10，再减 1 就是 9。", "把 6 拆成 5 和 1：15 - 5 = 10，10 - 1 = 9。",
          diff=2, strategy="decompose", math_check="15-6=9", success="还剩 9 颗！", explanation="15 - 6 = 15 - 5 - 1 = 10 - 1 = 9。"),
        C("NG19-T5", "两次拿走后还剩几颗", "12 颗糖，姐姐拿走 4 颗，弟弟又拿走 3 颗，还剩几颗？",
          clue_cards(["原来有 12 颗糖", "姐姐拿走 4 颗", "弟弟又拿走 3 颗"]),
          [opt("4", "4 颗", why="多减了 1 颗"), opt("5", "5 颗"), opt("6", "6 颗", why="少减了 1 颗")],
          ["5"], "先算 12 - 4 = 8，再算 8 - 3 = 5。", "分两步拿走，一步一步算。",
          diff=3, strategy="mixed", math_check="12-4-3=5", transfer=True,
          success="还剩 5 颗糖！", explanation="12 - 4 = 8，8 - 3 = 5，所以还剩 5 颗。"),
    ]
)
add_lesson(
    "sub", 2, "小鱼回家", "减法与数轴",
    "海湾里的小鱼要游回大海。鱼缸里原来有一些小鱼，游走了一部分，还剩多少条呢？",
    "理解“游走”就是“拿走”，能计算 11—16 的减法，并在数轴上向左跳验证。",
    [
        C("NG20-T1", "11 条小鱼游走 5 条", "鱼缸里有 11 条小鱼，有 5 条游回大海，鱼缸里还剩几条？",
          emoji_row(["🐟"] * 11, 6),
          [opt("5", "5 条", why="少数了 1 条"), opt("6", "6 条"), opt("7", "7 条", why="多数了 1 条")],
          ["6"], "11 先游走 1 条到 10，再游走 4 条到 6。", "11 - 5 = 6。",
          math_check="11-5=6", success="鱼缸里还剩 6 条小鱼！", explanation="11 条游走 5 条，11 - 5 = 6。"),
        Q("NG20-T2", "14 条小鱼游走 6 条", "鱼缸里有 14 条小鱼，游走 6 条。请把鱼缸里的小鱼变成 8 条。",
          "adjust-count", "🐟", "小鱼", 14, [bucket("tank", "鱼缸（剩 8 条）", "🐠", 8)],
          "14 - 4 = 10，再拿走 2 条到 8，一共游走 6 条。", "一条一条拿走，数到 8。",
          initial=14, target=8, diff=2, strategy="decompose", math_check="14-6=8",
          success="14 - 6 = 8，还剩 8 条小鱼！", explanation="14 条游走 6 条，14 - 6 = 8。"),
        C("NG20-T3", "9 条小鱼游走 2 条", "9 条小鱼游走 2 条，还剩几条？",
          emoji_row(["🐠"] * 9, 5),
          [opt("6", "6 条", why="少数了 1 条"), opt("7", "7 条"), opt("8", "8 条", why="多数了 1 条")],
          ["7"], "从 9 往回数 2 个：8、7。", "9 - 2 = 7。",
          math_check="9-2=7", success="还剩 7 条！", explanation="9 - 2 = 7。"),
        Q("NG20-T4", "16 条小鱼游走 7 条", "鱼缸里有 16 条小鱼，游走 7 条。请让鱼缸里剩下 9 条。",
          "adjust-count", "🐠", "小鱼", 16, [bucket("tank", "鱼缸（剩 9 条）", "🐠", 9)],
          "16 - 6 = 10，再拿走 1 条到 9，一共游走 7 条。", "先拿走 6 条到 10，再拿走 1 条。",
          initial=16, target=9, diff=2, strategy="decompose", math_check="16-7=9",
          success="16 - 7 = 9，还剩 9 条小鱼！", explanation="16 条游走 7 条，16 - 7 = 9。"),
        NJ("NG20-T5", "15 往左跳 6 格", "小鱼在 15 号水草边，向左游 6 格回家，会到几号？请用数轴跳一跳。",
           15, -6, "🐟", "15 往左先跳 5 格到 10，再跳 1 格到 9。", "往左跳一格，数就少 1。",
           diff=2, strategy="decompose", math_check="15-6=9", transfer=True,
           success="小鱼游到了 9 号水草！", explanation="15 往左跳 6 格，15 - 6 = 9。"),
    ]
)
add_lesson(
    "sub", 3, "玩具送朋友", "送出与剩下",
    "玩具角的架子上摆满玩具，小主人把一些玩具送给好朋友，架子上还剩几件？",
    "能解决“送出后还剩多少”的减法问题，初步接触退位减法（13-5）。",
    [
        Q("NG21-T1", "12 件玩具送出 4 件", "架子上有 12 件玩具，送出 4 件。请让架子上剩下 8 件。",
          "adjust-count", "🧸", "玩具", 12, [bucket("shelf", "玩具架（剩 8 件）", "🧸", 8)],
          "12 先拿走 2 件到 10，再拿走 2 件到 8。", "一件一件拿，数到 8 为止。",
          initial=12, target=8, diff=2, strategy="decompose", math_check="12-4=8",
          success="12 - 4 = 8，还剩 8 件玩具！", explanation="12 件送出 4 件，12 - 4 = 8。"),
        C("NG21-T2", "11 件玩具送出 3 件", "11 件玩具送走 3 件，还剩几件？",
          part_whole(11, 3, "?"),
          [opt("7", "7 件", why="少数了 1 件"), opt("8", "8 件"), opt("9", "9 件", why="多数了 1 件")],
          ["8"], "11 先拿走 1 件到 10，再拿走 2 件到 8。", "11 - 3 = 8。",
          diff=2, strategy="decompose", math_check="11-3=8", success="还剩 8 件！", explanation="11 - 3 = 8。"),
        Q("NG21-T3", "15 件玩具送出 8 件", "架子上有 15 件玩具，送出 8 件。请让架子上剩下 7 件。",
          "adjust-count", "🧸", "玩具", 15, [bucket("shelf", "玩具架（剩 7 件）", "🧸", 7)],
          "15 先拿走 5 件到 10，再拿走 3 件到 7，一共拿走 8 件。", "先减到 10，再减剩下的。",
          initial=15, target=7, diff=2, strategy="make-ten", math_check="15-8=7",
          success="15 - 8 = 7，还剩 7 件玩具！", explanation="15 - 8 = 15 - 5 - 3 = 10 - 3 = 7。"),
        C("NG21-T4", "18 件玩具送出 9 件", "18 件玩具送朋友 9 件，还剩几件？",
          part_whole(18, 9, "?"),
          [opt("8", "8 件", why="少数了 1 件"), opt("9", "9 件"), opt("10", "10 件", why="多数了 1 件")],
          ["9"], "18 先拿走 8 件到 10，再拿走 1 件到 9。", "18 - 9 = 9，两个部分一样多。",
          diff=2, strategy="make-ten", math_check="18-9=9", success="还剩 9 件玩具！", explanation="18 - 9 = 18 - 8 - 1 = 10 - 1 = 9。"),
        MT("NG21-T5", "13 件玩具送出 5 件", "玩具架上有 13 件玩具（10 件一盒和 3 件散的），要送出 5 件。请把要送走的玩具拿到“送朋友”盘子里，再选出还剩几件。",
           "subtract", 10, 3, 13, "🧸", "玩具", "先拿走散着的 3 件，再从整十盒里拿 2 件，一共拿走 5 件。",
           "13 - 3 = 10，再拿走 2 件，10 - 2 = 8。", subtract=5, diff=3, math_check="13-5=8", transfer=True,
           success="13 - 5 = 8，还剩 8 件玩具！", explanation="13 - 5 = 13 - 3 - 2 = 10 - 2 = 8。"),
    ]
)
add_lesson(
    "sub", 4, "两个小队比人数", "比多少与差",
    "海湾边两小队小朋友在集合，红队和蓝队人数不一样多，相差几个人呢？",
    "通过比较两队人数理解“相差多少”，能用较大数减较小数求差。",
    [
        C("NG22-T1", "红队比蓝队多几人", "红队有 12 人，蓝队有 8 人，红队比蓝队多几人？",
          compare_bars([{"label": "红队", "count": 12, "color": "#ef6f6c"}, {"label": "蓝队", "count": 8, "color": "#6c9df5"}]),
          [opt("3", "3 人", why="少数了 1 人"), opt("4", "4 人"), opt("5", "5 人", why="多数了 1 人")],
          ["4"], "把两队一一对应，红队多出来的就是 12 - 8。", "从 8 数到 12：9、10、11、12，一共 4 人。",
          math_check="12-8=4", success="红队比蓝队多 4 人！", explanation="求相差多少用减法：12 - 8 = 4。"),
        C("NG22-T2", "乙队比甲队少几人", "甲队有 14 人，乙队有 9 人，乙队比甲队少几人？",
          compare_bars([{"label": "甲队", "count": 14, "color": "#f3b74c"}, {"label": "乙队", "count": 9, "color": "#5dbd8a"}]),
          [opt("4", "4 人", why="少数了 1 人"), opt("5", "5 人"), opt("6", "6 人", why="多数了 1 人")],
          ["5"], "求少几人也是求相差多少：14 - 9。把 9 拆成 4 和 5，14 - 4 = 10，10 - 5 = 5。", "9 拆成 4 和 5：14 - 4 = 10，10 - 5 = 5。",
          diff=2, strategy="decompose", math_check="14-9=5", success="乙队比甲队少 5 人！", explanation="14 - 9 = 14 - 4 - 5 = 10 - 5 = 5。"),
        C("NG22-T3", "两队相差几人", "小猫队有 11 人，小狗队有 6 人，两队相差几人？",
          compare_bars([{"label": "小猫队", "count": 11, "color": "#ef6f6c"}, {"label": "小狗队", "count": 6, "color": "#6c9df5"}]),
          [opt("4", "4 人", why="少数了 1 人"), opt("5", "5 人"), opt("6", "6 人", why="多数了 1 人")],
          ["5"], "11 - 6：先算 11 - 1 = 10，再算 10 - 5 = 5。", "把 6 拆成 1 和 5，11 - 1 = 10，10 - 5 = 5。",
          diff=2, strategy="decompose", math_check="11-6=5", success="两队相差 5 人！", explanation="11 - 6 = 11 - 1 - 5 = 10 - 5 = 5。"),
        Q("NG22-T4", "蓝队再添几人一样多", "蓝队现在有 9 人，红队有 15 人。蓝队还要来几人，就和红队一样多？",
          "adjust-count", "👦", "小朋友", 20, [bucket("blue", "蓝队（目标 15 人）", "🔵", 15)],
          "从 9 数到 15：10、11、12、13、14、15，一共 6 人。", "15 - 9 = 6。",
          initial=9, target=15, diff=2, strategy="inverse", math_check="15-9=6",
          success="再来 6 人，蓝队和红队一样多！", explanation="求还要添多少用减法：15 - 9 = 6。"),
        C("NG22-T5", "再添几人就一样多", "一队有 13 人，另一队有 7 人，另一队再添几人就一样多？",
          compare_bars([{"label": "一队", "count": 13, "color": "#6c9df5"}, {"label": "另一队", "count": 7, "color": "#f3b74c"}]),
          [opt("5", "5 人", why="少数了 1 人"), opt("6", "6 人"), opt("7", "7 人", why="多数了 1 人")],
          ["6"], "从 7 数到 13：8、9、10、11、12、13，一共 6 人。", "13 - 7 = 6。",
          diff=2, strategy="inverse", math_check="13-7=6", transfer=True,
          success="再添 6 人就一样多啦！", explanation="13 - 7 = 6，所以再添 6 人。"),
    ]
)
add_lesson(
    "sub", 5, "数字倒退跳", "数轴上的减法",
    "海湾边的小螃蟹在数轴上横着走，每往左走一格，数字就少 1。",
    "在数轴上体验减法“向左跳”，能计算 20 以内退位减法并验证落点。",
    [
        NJ("NG23-T1", "从 12 往左跳 4 格", "小螃蟹从 12 出发，向左走 4 格，会到几？",
           12, -4, "🦀", "从 12 往左数 4 格：11、10、9、8。", "往左跳一格数一个数。",
           math_check="12-4=8", success="小螃蟹走到了 8！", explanation="从 12 向左跳 4 格，12 - 4 = 8。"),
        NJ("NG23-T2", "从 16 往左跳 7 格", "小螃蟹从 16 出发，向左走 7 格，会到几？",
           16, -7, "🦀", "16 先往左跳 6 格到 10，再跳 1 格到 9。", "把 7 拆成 6 和 1，先退到 10。",
           diff=2, strategy="decompose", math_check="16-7=9", success="小螃蟹走到了 9！", explanation="16 - 7 = 16 - 6 - 1 = 10 - 1 = 9。"),
        C("NG23-T3", "数轴倒退 6 格", "小兔从 14 向左跳 6 格，会落在哪个数上？",
          number_line_visual(0, 20, highlight=14, hops=[8, 14]),
          [opt("7", "7", why="多退了一格"), opt("8", "8"), opt("9", "9", why="少退了一格")],
          ["8"], "14 先退 4 格到 10，再退 2 格到 8。", "14 - 4 = 10，10 - 2 = 8。",
          diff=2, strategy="decompose", math_check="14-6=8", success="落点是 8！", explanation="14 - 6 = 14 - 4 - 2 = 10 - 2 = 8。"),
        NJ("NG23-T4", "从 13 往左跳 5 格", "小螃蟹从 13 出发，向左走 5 格，会到几？",
           13, -5, "🦀", "13 先退 3 格到 10，再退 2 格到 8。", "13 - 3 = 10，10 - 2 = 8。",
           diff=2, strategy="decompose", math_check="13-5=8", success="小螃蟹走到了 8！", explanation="13 - 5 = 13 - 3 - 2 = 10 - 2 = 8。"),
        NJ("NG23-T5", "从 18 往左跳 9 格", "小兔从 18 出发，向左跳 9 格，会到几？",
           18, -9, "🐰", "18 先退 8 格到 10，再退 1 格到 9。", "18 - 8 = 10，10 - 1 = 9。",
           diff=2, strategy="decompose", math_check="18-9=9", transfer=True,
           success="小兔跳到了 9！", explanation="18 - 9 = 18 - 8 - 1 = 10 - 1 = 9。"),
    ]
)
add_lesson(
    "sub", 6, "减法救援任务", "退位减法综合",
    "减法海湾收到求助：糖果、玩具和小鱼都遇到退位减法难题，请你穿过障碍去救援！",
    "会用“破十/分步减”计算 13-5、14-6、15-8 等退位减法，并完成路线救援任务。",
    [
        MT("NG24-T1", "13 条小鱼游走 5 条", "鱼缸里有 13 条小鱼（10 条一大组和 3 条散的），游走了 5 条。请把游走的 5 条拖到“游走”盘里，再选出还剩几条。",
           "subtract", 10, 3, 13, "🐟", "小鱼", "先把散的 3 条拿走，再从 10 条里拿 2 条。", "13 - 3 = 10，10 - 2 = 8。",
           subtract=5, diff=2, strategy="make-ten", math_check="13-5=8",
           success="13 - 5 = 8，还剩 8 条小鱼！", explanation="13 - 5 = 13 - 3 - 2 = 10 - 2 = 8。"),
        MT("NG24-T2", "14 个苹果拿走 6 个", "盘子里有 14 个苹果（10 个一盒和 4 个散的），拿走了 6 个。请把拿走的苹果拖到盘子里，再选出还剩几个。",
           "subtract", 10, 4, 14, "🍎", "苹果", "先拿走散的 4 个，再从 10 个里拿 2 个。", "14 - 4 = 10，10 - 2 = 8。",
           subtract=6, diff=2, strategy="make-ten", math_check="14-6=8",
           success="14 - 6 = 8，还剩 8 个苹果！", explanation="14 - 6 = 14 - 4 - 2 = 10 - 2 = 8。"),
        C("NG24-T3", "15 减 8 等于几", "算一算：15 - 8 = ?",
          part_whole(15, 8, "?"),
          [opt("6", "6", why="少数了 1"), opt("7", "7"), opt("8", "8", why="多数了 1")],
          ["7"], "15 先减 5 到 10，8 拆成 5 和 3，10 - 3 = 7。", "15 - 5 = 10，10 - 3 = 7。",
          diff=2, strategy="decompose", math_check="15-8=7", success="15 - 8 = 7！", explanation="15 - 8 = 15 - 5 - 3 = 10 - 3 = 7。"),
        NJ("NG24-T4", "12 往左跳 7 格", "小兔从 12 出发，向左跳 7 格去救援，会落在几？",
           12, -7, "🐰", "12 先退 2 格到 10，再退 5 格到 5。", "12 - 2 = 10，10 - 5 = 5。",
           diff=2, strategy="decompose", math_check="12-7=5", success="小兔落在了 5！", explanation="12 - 7 = 12 - 2 - 5 = 10 - 5 = 5。"),
        GP("NG24-T5", "穿过海湾去救援", "小兔要穿过海湾去救小鱼：从起点出发，绕开石头障碍，走到终点小屋。走最短路哦！",
           4, 4, (3, 0), (0, 3), "🐰", "🏠",
           [(1, 1, "🪨"), (2, 1, "🪨"), (2, 2, "🪨")],
           "先往上走到第一行，再沿着最上面一行往右走。", "点方向键：上、上、上、右、右、右。",
           diff=2, transfer=True,
           success="小兔顺利到达小屋，救援成功！", explanation="从起点向上走到顶行，再向右走到终点，一共 6 步。"),
    ]
)

# ============================================================
# 05 凑十魔法屋 · 凑十策略
# ============================================================
add_lesson(
    "maketen", 1, "寻找十个好朋友", "10 的组成",
    "凑十魔法屋里住着数字好朋友：两个数手拉手，正好能凑成 10。快来找找它们吧！",
    "熟练记住 10 的组成（1和9、2和8、3和7、4和6、5和5），为凑十法打基础。",
    [
        C("NG25-T1", "7 的好朋友是几", "7 和几是好朋友，合起来正好是 10？",
          part_whole(10, 7, "?"),
          [opt("2", "2", why="7+2=9"), opt("3", "3"), opt("4", "4", why="7+4=11")],
          ["3"], "从 7 接着数到 10：8、9、10，一共 3 个。", "7 + 3 = 10。",
          math_check="7+3=10", success="7 的好朋友是 3！", explanation="7 和 3 合起来是 10，7 + 3 = 10。"),
        S("NG25-T2", "补全 10 的好朋友算式", "6 + ? = 10，把问号里的数放进算式。",
          "fill-blanks", num_tokens([3, 4, 5, 6, 10]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "6 再添 4 个就满 10。", "从 6 接着数：7、8、9、10，数了 4 个。",
          math_check="6+4=10",
          slots=[slot("s1", fixed=6), slot("s2", fixed="+"), slot("s3", expected=4), slot("s4", fixed="="), slot("s5", fixed=10)],
          success="6 和 4 是好朋友！", explanation="6 + 4 = 10。"),
        C("NG25-T3", "哪两堆合起来是 10", "下面哪些数对合起来正好是 10？",
          clue_cards(["两个数手拉手", "合起来正好是 10"]),
          [opt("a", "3 和 7"), opt("b", "4 和 6"), opt("c", "5 和 4", why="5+4=9"), opt("d", "8 和 2")],
          ["a", "b", "d"], "3+7=10，4+6=10，8+2=10；5+4=9。", "一组一组加起来检查。",
          math_check="3+7=10", multi_note="10 的好朋友不止一对，全部找出来吧。",
          success="你找到了三对好朋友！", explanation="3 + 7 = 10，4 + 6 = 10，8 + 2 = 10；5 + 4 = 9。"),
        CL("NG25-T4", "9 的好朋友密码", "9 的好朋友是几？请拨出这个数字打开魔法盒。",
           1, 1, "9 只差 1 个就到 10 了。", "9 + 1 = 10。",
           strategy="inverse", math_check="9+1=10", success="密码 1，魔法盒打开啦！", explanation="9 + 1 = 10，所以 9 的好朋友是 1。"),
        S("NG25-T5", "补全 8 的好朋友算式", "? + 8 = 10，把缺少的数字放进问号格。",
          "fill-blanks", num_tokens([1, 2, 3, 8, 10]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "8 再添 2 个就满 10。", "10 - 8 = 2。",
          diff=2, strategy="inverse", math_check="2+8=10", transfer=True,
          slots=[slot("s1", expected=2), slot("s2", fixed="+"), slot("s3", fixed=8), slot("s4", fixed="="), slot("s5", fixed=10)],
          success="8 和 2 是好朋友！", explanation="2 + 8 = 10。"),
    ]
)
add_lesson(
    "maketen", 2, "帮数字找朋友", "补十练习",
    "魔法屋里的数字宝宝走丢了朋友，有的只记得自己还差几个到 10，请你帮帮它们。",
    "会求“几和几凑成 10”，能根据一个数快速说出它的凑十伙伴。",
    [
        CL("NG26-T1", "5 的好朋友", "5 找朋友凑成 10，另一个数是几？",
           5, 1, "5 和 5 合起来是 10。", "两只手各有 5 根手指，合起来就是 10。",
           math_check="5+5=10", success="密码 5，好朋友找到啦！", explanation="5 + 5 = 10。"),
        S("NG26-T2", "8 还差几个到 10", "8 + ? = 10，请补全算式。",
          "fill-blanks", num_tokens([1, 2, 3, 8, 10]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "从 8 数到 10：9、10，一共 2 个数。", "8 + 2 = 10。",
          diff=2, strategy="inverse", math_check="8+2=10",
          slots=[slot("s1", fixed=8), slot("s2", fixed="+"), slot("s3", expected=2), slot("s4", fixed="="), slot("s5", fixed=10)],
          success="8 还差 2 个到 10！", explanation="8 + 2 = 10。"),
        C("NG26-T3", "6 还差几个到 10", "6 还差几个就满 10 了？",
          part_whole(10, 6, "?"),
          [opt("3", "3", why="6+3=9"), opt("4", "4"), opt("5", "5", why="6+5=11")],
          ["4"], "从 6 数到 10：7、8、9、10，一共 4 个。", "6 + 4 = 10。",
          diff=1, math_check="6+4=10", success="6 还差 4 个就满 10！", explanation="6 + 4 = 10。"),
        CL("NG26-T4", "10 去掉 7 还剩几", "10 = 7 + ?，问号里的数是几？",
           3, 1, "7 再添 3 个就是 10。", "10 - 7 = 3。",
           diff=2, strategy="inverse", math_check="7+3=10", success="密码 3，7 的好朋友是 3！", explanation="7 + 3 = 10。"),
        C("NG26-T5", "哪些数对合起来是 10", "下面哪些数对合起来是 10？",
          clue_cards(["1 和 9", "3 和 7", "5 和 5"]),
          [opt("a", "1 和 9"), opt("b", "3 和 7"), opt("c", "4 和 5", why="4+5=9"), opt("d", "6 和 4")],
          ["a", "b", "d"], "1+9=10，3+7=10，6+4=10；4+5=9。", "一组一组加起来算一算。",
          diff=2, math_check="4+6=10", transfer=True, multi_note="只要合起来是 10，就是好朋友。",
          success="10 的好朋友全找到啦！", explanation="1 + 9 = 10，3 + 7 = 10，6 + 4 = 10；4 + 5 = 9。"),
    ]
)
add_lesson(
    "maketen", 3, "魔法搬运工", "8+5 凑十法",
    "魔法搬运工小猪遇到了难题：8 个苹果和 5 个苹果，怎样搬一搬，让计算变得一眼就看出来？",
    "亲自把 5 中的 2 个苹果拖到 8 这边凑成 10，发现 8+5 = 8+2+3 = 10+3 = 13，数量始终不变。",
    [
        MT("NG27-T1", "搬 2 个苹果凑成 10", "左边有 8 个苹果，右边有 5 个苹果。请把右边的苹果拖 2 个到左边，让左边凑成 10，再看看右边还剩几个，最后选出 8+5 的答案。",
           "add", 8, 5, 13, "🍎", "苹果",
           "8 还差 2 个就到 10，从右边的 5 个里拖 2 个过去。", "拖 1 个数 1：9、10！左边满十啦，右边还剩 3 个。",
           diff=2, strategy="make-ten", math_check="8+5=13",
           success="8 + 5 = 8 + 2 + 3 = 10 + 3 = 13！你发现了凑十法！",
           explanation="从 5 里拿出 2 个给 8，8 + 2 = 10；5 拿走 2 还剩 3，10 + 3 = 13。苹果总数一直是 13 个。"),
        C("NG27-T2", "从 5 里拿几个给 8", "算 8 + 5 时，8 还差几个到 10？应该从 5 里拿几个给 8？",
          part_whole(10, 8, "?"),
          [opt("1", "拿 1 个", why="8+1=9，还没满十"), opt("2", "拿 2 个"), opt("3", "拿 3 个", why="拿多了")],
          ["2"], "8 再添 2 个正好是 10。", "8 + 2 = 10。",
          strategy="make-ten", math_check="8+2=10", success="拿 2 个给 8，正好凑成 10！", explanation="8 + 2 = 10，所以从 5 里拿 2 个给 8。"),
        MT("NG27-T3", "搬 1 个橘子给 9", "左边有 9 个橘子，右边有 4 个橘子。请把右边的橘子拖到左边，让左边凑成 10，再选出 9+4 的答案。",
           "add", 9, 4, 13, "🍊", "橘子",
           "9 只差 1 个到 10，从右边的 4 个里拖 1 个过去。", "9 + 1 = 10，右边还剩 3 个，10 + 3 = 13。",
           diff=2, strategy="make-ten", math_check="9+4=13",
           success="9 + 4 = 9 + 1 + 3 = 10 + 3 = 13！", explanation="从 4 里拿 1 个给 9 凑成 10，还剩 3 个，10 + 3 = 13。"),
        C("NG27-T4", "凑十后还剩几个", "把 5 里的 2 个苹果搬到 8 这边凑成 10 后，5 这边还剩几个？",
          part_whole(5, 2, "?"),
          [opt("2", "2 个", why="少数了 1 个"), opt("3", "3 个"), opt("4", "4 个", why="多数了 1 个")],
          ["3"], "5 拿走 2 个，还剩 3 个。", "5 - 2 = 3。",
          diff=1, strategy="decompose", math_check="5-2=3", success="5 还剩 3 个！", explanation="5 拆成 2 和 3，拿走 2 个后还剩 3 个。"),
        MT("NG27-T5", "换一批苹果 8+6", "魔法搬运工又拿来 8 个苹果和 6 个苹果。请把右边的苹果拖到左边凑成 10，再选出 8+6 的答案。",
           "add", 8, 6, 14, "🍎", "苹果",
           "8 还差 2 个到 10，从 6 里拖 2 个过去，右边还剩 4 个。", "10 + 4 = 14。",
           diff=3, strategy="make-ten", math_check="8+6=14", transfer=True,
           success="8 + 6 = 8 + 2 + 4 = 10 + 4 = 14！", explanation="从 6 里拿 2 个给 8 凑成 10，还剩 4 个，10 + 4 = 14。"),
    ]
)
add_lesson(
    "maketen", 4, "小兔凑十比赛", "9+4、8+6、7+5",
    "小兔们在凑十魔法屋里举行搬运比赛，谁都能把苹果搬一搬，让计算又快又清楚。",
    "独立完成 9+4、8+6、7+5 等凑十操作，能说出“拆小数、凑大数”的过程。",
    [
        MT("NG28-T1", "小兔搬萝卜 9+4", "左边 9 根萝卜，右边 4 根萝卜。请把右边的萝卜拖到左边凑成 10，再选出 9+4 的答案。",
           "add", 9, 4, 13, "🥕", "萝卜", "9 差 1 个到 10，从 4 里拖 1 个过去，右边剩 3 个。", "9 + 1 = 10，10 + 3 = 13。",
           diff=2, strategy="make-ten", math_check="9+4=13",
           success="9 + 4 = 10 + 3 = 13！", explanation="9 + 4 = 9 + 1 + 3 = 10 + 3 = 13。"),
        MT("NG28-T2", "小兔搬萝卜 8+6", "左边 8 根萝卜，右边 6 根萝卜。请把右边的萝卜拖 2 个到左边凑成 10，再选出答案。",
           "add", 8, 6, 14, "🥕", "萝卜", "8 差 2 个到 10，从 6 里拖 2 个过去，右边剩 4 个。", "8 + 2 = 10，10 + 4 = 14。",
           diff=2, strategy="make-ten", math_check="8+6=14",
           success="8 + 6 = 10 + 4 = 14！", explanation="8 + 6 = 8 + 2 + 4 = 10 + 4 = 14。"),
        MT("NG28-T3", "小兔搬萝卜 7+5", "左边 7 根萝卜，右边 5 根萝卜。请把右边的萝卜拖到左边凑成 10，再选出答案。",
           "add", 7, 5, 12, "🥕", "萝卜", "7 差 3 个到 10，从 5 里拖 3 个过去，右边剩 2 个。", "7 + 3 = 10，10 + 2 = 12。",
           diff=2, strategy="make-ten", math_check="7+5=12",
           success="7 + 5 = 10 + 2 = 12！", explanation="7 + 5 = 7 + 3 + 2 = 10 + 2 = 12。"),
        C("NG28-T4", "凑十后剩下的数", "9 + 4 把 4 里的 1 给 9 凑成 10 后，还剩下几个？",
          part_whole(4, 1, "?"),
          [opt("2", "2 个", why="少数了 1 个"), opt("3", "3 个"), opt("4", "4 个", why="多数了 1 个")],
          ["3"], "4 拿走 1 个，还剩 3 个。", "4 - 1 = 3。",
          diff=1, strategy="decompose", math_check="4-1=3", success="还剩下 3 个！", explanation="4 拆成 1 和 3，拿走 1 个后剩下 3 个。"),
        MT("NG28-T5", "小兔搬萝卜 6+8", "左边 6 根萝卜，右边 8 根萝卜。请把右边的萝卜拖到左边凑成 10，再选出答案。",
           "add", 6, 8, 14, "🥕", "萝卜", "6 差 4 个到 10，从 8 里拖 4 个过去，右边剩 4 个。", "6 + 4 = 10，10 + 4 = 14。",
           diff=3, strategy="make-ten", math_check="6+8=14", transfer=True,
           success="6 + 8 = 10 + 4 = 14！", explanation="6 + 8 = 6 + 4 + 4 = 10 + 4 = 14。"),
    ]
)
add_lesson(
    "maketen", 5, "不同路线到达十", "多种凑十方法",
    "通往 10 的路不止一条！你可以拆第一个数，也可以拆第二个数，还可以用数轴跳过去。",
    "理解凑十法有多种路线（拆小数或拆大数、数轴跳），能灵活选择并判断多种正确答案。",
    [
        C("NG29-T1", "哪两种方法也能凑成 10", "7 + 3 = 10，下面哪些数对合起来也是 10？",
          clue_cards(["想一想 10 的好朋友", "可以把 10 拆成不同的一部分"]),
          [opt("a", "8 和 2"), opt("b", "6 和 4"), opt("c", "5 和 6", why="5+6=11"), opt("d", "9 和 1")],
          ["a", "b", "d"], "8+2=10，6+4=10，9+1=10；5+6=11。", "一组一组加一加。",
          diff=2, strategy="make-ten", math_check="8+2=10", multi_note="凑十的路线不止一条，只要合起来是 10 就对。",
          success="你找到了三条到 10 的路线！", explanation="8 + 2 = 10，6 + 4 = 10，9 + 1 = 10；5 + 6 = 11。"),
        C("NG29-T2", "哪些数对是 10", "下面哪些数对合起来等于 10？",
          clue_cards(["4 + 6 = 10", "5 + 5 = 10", "7 + 3 = 10"]),
          [opt("a", "4 和 6"), opt("b", "5 和 5"), opt("c", "3 和 8", why="3+8=11"), opt("d", "7 和 3")],
          ["a", "b", "d"], "4+6=10，5+5=10，7+3=10；3+8=11。", "试着凑一凑，看看哪组正好满 10。",
          math_check="5+5=10", multi_note="10 可以分成很多对好朋友。",
          success="找得真齐全！", explanation="4 + 6 = 10，5 + 5 = 10，7 + 3 = 10；3 + 8 = 11。"),
        S("NG29-T3", "补全另一条路线", "6 + ? = 10，把缺少的数字放进问号格。",
          "fill-blanks", num_tokens([3, 4, 5, 6, 10]) + [token("+", "+", "➕"), token("=", "=", "=")],
          "从 6 数到 10 要数 4 个数。", "6 + 4 = 10。",
          math_check="6+4=10",
          slots=[slot("s1", fixed=6), slot("s2", fixed="+"), slot("s3", expected=4), slot("s4", fixed="="), slot("s5", fixed=10)],
          success="6 + 4 = 10，路线补全啦！", explanation="6 和 4 合起来是 10。"),
        NJ("NG29-T4", "从 6 跳到 10", "小青蛙从 6 出发，向右跳几格能到 10？请跳到 10 并确认。",
           6, 4, "🐸", "从 6 往右跳：7、8、9、10，一共 4 格。", "一格一格往右跳到 10。",
           math_check="6+4=10", success="小青蛙跳到了 10！", explanation="6 + 4 = 10，还要向右跳 4 格。"),
        MT("NG29-T5", "小兔再走一条凑十路", "左边 7 个苹果，右边 5 个苹果。请把右边的苹果拖到左边凑成 10，再选出 7+5 的答案。",
           "add", 7, 5, 12, "🍎", "苹果", "7 差 3 个到 10，从 5 里拖 3 个到左边，右边剩 2 个。", "10 + 2 = 12。",
           diff=2, strategy="make-ten", math_check="7+5=12", transfer=True,
           success="7 + 5 = 10 + 2 = 12！", explanation="7 + 5 = 7 + 3 + 2 = 10 + 2 = 12。"),
    ]
)
add_lesson(
    "maketen", 6, "凑十魔法师", "凑十法迁移",
    "恭喜你来到凑十魔法屋的最后一关！戴上魔法帽，把凑十法用到新的算式上吧。",
    "能把凑十法迁移到 8+7、9+7、6+9 等新算式，并能用“先凑十、再调整”的思路计算。",
    [
        MT("NG30-T1", "魔法草莓 8+7", "左边 8 颗草莓，右边 7 颗草莓。请把右边的草莓拖到左边凑成 10，再选出答案。",
           "add", 8, 7, 15, "🍓", "草莓", "8 差 2 个到 10，从 7 里拖 2 个过去，右边剩 5 个。", "8 + 2 = 10，10 + 5 = 15。",
           diff=2, strategy="make-ten", math_check="8+7=15",
           success="8 + 7 = 8 + 2 + 5 = 10 + 5 = 15！", explanation="从 7 里拿 2 给 8 凑成 10，还剩 5，10 + 5 = 15。"),
        MT("NG30-T2", "魔法草莓 9+7", "左边 9 颗草莓，右边 7 颗草莓。请把右边的草莓拖 1 个到左边凑成 10，再选出答案。",
           "add", 9, 7, 16, "🍓", "草莓", "9 差 1 个到 10，从 7 里拖 1 个过去，右边剩 6 个。", "9 + 1 = 10，10 + 6 = 16。",
           diff=2, strategy="make-ten", math_check="9+7=16",
           success="9 + 7 = 10 + 6 = 16！", explanation="9 + 7 = 9 + 1 + 6 = 10 + 6 = 16。"),
        CL("NG30-T3", "魔法密码锁", "8 + 5 的结果是几？请拨出密码。",
           13, 2, "8 差 2 到 10，5 拆成 2 和 3，10 + 3 = 13。", "先凑十，再加剩下的数。",
           strategy="make-ten", math_check="8+5=13", success="密码 13，魔法门打开啦！", explanation="8 + 5 = 8 + 2 + 3 = 10 + 3 = 13。"),
        C("NG30-T4", "多加 1 要减 1", "算 6 + 9 时，可以把 9 看成 10，先算 6 + 10 = 16。因为多加了 1，所以要再减去 1，结果是几？",
          clue_cards(["6 + 9 = 6 + 10 - 1", "16 - 1 = ?"]),
          [opt("14", "14", why="减多了"), opt("15", "15"), opt("16", "16", why="忘记减去多加的 1")],
          ["15"], "把 9 看成 10 多加了 1，16 再减 1 就是 15。", "6 + 10 = 16，16 - 1 = 15。",
          diff=2, strategy="make-ten", math_check="6+9=15", success="6 + 9 = 15，这个办法真巧妙！", explanation="6 + 9 = 6 + 10 - 1 = 16 - 1 = 15。"),
        MT("NG30-T5", "最后的魔法 6+9", "左边 6 颗草莓，右边 9 颗草莓。请把右边的草莓拖到左边凑成 10，再选出答案。",
           "add", 6, 9, 15, "🍓", "草莓", "6 差 4 个到 10，从 9 里拖 4 个过去，右边剩 5 个。", "6 + 4 = 10，10 + 5 = 15。",
           diff=3, strategy="make-ten", math_check="6+9=15", transfer=True,
           success="6 + 9 = 10 + 5 = 15！你成为凑十魔法师啦！", explanation="6 + 9 = 6 + 4 + 5 = 10 + 5 = 15。"),
    ]
)

# ============================================================
# 06 进退位冒险桥 · 进位加与退位减
# ============================================================
add_lesson(
    "bridge", 1, "进位加法入门", "9+3、9+4",
    "冒险桥的第一段是进位加法桥，小火车装着货物要上桥，满十就要向前进一位。",
    "通过凑十操作理解进位加法的道理，能计算 9+3、9+4、8+4 等算式。",
    [
        MT("NG31-T1", "火车运货 9+3", "左边 9 箱货物，右边 3 箱货物。请把右边的箱子拖 1 个到左边凑成 10，再选出总数。",
           "add", 9, 3, 12, "📦", "箱子", "9 差 1 个到 10，从 3 里拖 1 个过去，还剩 2 个。", "9 + 1 = 10，10 + 2 = 12。",
           diff=2, strategy="make-ten", math_check="9+3=12",
           success="9 + 3 = 10 + 2 = 12！", explanation="9 + 3 = 9 + 1 + 2 = 10 + 2 = 12。"),
        NJ("NG31-T2", "从 9 往右跳 3 格", "小火车从 9 号站出发，向右开 3 格，会到几号站？",
           9, 3, "🚂", "从 9 往右跳：10、11、12。", "一格一格往右数。",
           strategy="direct-count", math_check="9+3=12", success="火车开到了 12 号站！", explanation="9 + 3 = 12。"),
        C("NG31-T3", "9 + 4 等于几", "算一算：9 + 4 = ?",
          ten_frame(9, 4),
          [opt("12", "12", why="少数了 1"), opt("13", "13"), opt("14", "14", why="多数了 1")],
          ["13"], "9 再添 1 个满 10，4 拆成 1 和 3，10 + 3 = 13。", "先凑十，再加剩下的 3。",
          diff=2, strategy="make-ten", math_check="9+4=13", success="9 + 4 = 13！", explanation="9 + 4 = 9 + 1 + 3 = 10 + 3 = 13。"),
        C("NG31-T4", "9+3 凑十后剩几", "把 3 里的 1 给 9 凑成 10 后，算式变成 10 + 几？",
          part_whole(3, 1, "?"),
          [opt("1", "1", why="以为还剩 1"), opt("2", "2"), opt("3", "3", why="忘记拿走 1")],
          ["2"], "3 拿走 1 个，还剩 2 个。", "9 + 1 = 10，3 - 1 = 2，变成 10 + 2。",
          diff=1, strategy="decompose", math_check="3-1=2", success="变成 10 + 2 = 12！", explanation="3 拆成 1 和 2，给 9 一个后还剩 2 个，10 + 2 = 12。"),
        MT("NG31-T5", "火车运货 8+4", "左边 8 箱货物，右边 4 箱货物。请把右边的箱子拖 2 个到左边凑成 10，再选出总数。",
           "add", 8, 4, 12, "📦", "箱子", "8 差 2 个到 10，从 4 里拖 2 个过去，还剩 2 个。", "8 + 2 = 10，10 + 2 = 12。",
           diff=2, strategy="make-ten", math_check="8+4=12", transfer=True,
           success="8 + 4 = 10 + 2 = 12！", explanation="8 + 4 = 8 + 2 + 2 = 10 + 2 = 12。"),
    ]
)
add_lesson(
    "bridge", 2, "进位加法进阶", "8+7、9+8",
    "冒险桥中段的风更大啦，算式变成了 8+7 和 9+8，不过凑十法依然能帮我们稳稳过桥。",
    "熟练用凑十法计算 8+7、9+8、7+6、7+8 等进位加法，并能独立完成拖拽操作。",
    [
        MT("NG32-T1", "搬运苹果 8+7", "左边 8 个苹果，右边 7 个苹果。请把右边的苹果拖 2 个到左边凑成 10，再选出答案。",
           "add", 8, 7, 15, "🍎", "苹果", "8 差 2 个到 10，从 7 里拖 2 个过去，右边剩 5 个。", "8 + 2 = 10，10 + 5 = 15。",
           diff=2, strategy="make-ten", math_check="8+7=15",
           success="8 + 7 = 10 + 5 = 15！", explanation="8 + 7 = 8 + 2 + 5 = 10 + 5 = 15。"),
        MT("NG32-T2", "搬运苹果 9+8", "左边 9 个苹果，右边 8 个苹果。请把右边的苹果拖 1 个到左边凑成 10，再选出答案。",
           "add", 9, 8, 17, "🍎", "苹果", "9 差 1 个到 10，从 8 里拖 1 个过去，右边剩 7 个。", "9 + 1 = 10，10 + 7 = 17。",
           diff=2, strategy="make-ten", math_check="9+8=17",
           success="9 + 8 = 10 + 7 = 17！", explanation="9 + 8 = 9 + 1 + 7 = 10 + 7 = 17。"),
        CL("NG32-T3", "进阶密码锁", "8 + 7 的结果是几？请拨出密码。",
           15, 2, "8 差 2 到 10，7 拆成 2 和 5，10 + 5 = 15。", "先凑十，再加剩下的数。",
           diff=2, strategy="make-ten", math_check="8+7=15", success="密码 15，桥门打开啦！", explanation="8 + 7 = 8 + 2 + 5 = 10 + 5 = 15。"),
        C("NG32-T4", "7 + 6 等于几", "算一算：7 + 6 = ?",
          ten_frame(7, 6),
          [opt("12", "12", why="少数了 1"), opt("13", "13"), opt("14", "14", why="多数了 1")],
          ["13"], "7 差 3 到 10，6 拆成 3 和 3，10 + 3 = 13。", "先凑十，再加剩下的 3。",
          diff=2, strategy="make-ten", math_check="7+6=13", success="7 + 6 = 13！", explanation="7 + 6 = 7 + 3 + 3 = 10 + 3 = 13。"),
        MT("NG32-T5", "搬运苹果 7+8", "左边 7 个苹果，右边 8 个苹果。请把右边的苹果拖 3 个到左边凑成 10，再选出答案。",
           "add", 7, 8, 15, "🍎", "苹果", "7 差 3 个到 10，从 8 里拖 3 个过去，右边剩 5 个。", "7 + 3 = 10，10 + 5 = 15。",
           diff=3, strategy="make-ten", math_check="7+8=15", transfer=True,
           success="7 + 8 = 10 + 5 = 15！", explanation="7 + 8 = 7 + 3 + 5 = 10 + 5 = 15。"),
    ]
)
add_lesson(
    "bridge", 3, "进位加法变化", "6+9、5+8",
    "冒险桥的桥面会变换方向：有时大数在前面，有时小数在前面，凑十的魔法始终不变。",
    "能灵活处理进位加法中两个加数位置变化的情况，找出得数相同的多个算式。",
    [
        MT("NG33-T1", "橘子过桥 6+9", "左边 6 个橘子，右边 9 个橘子。请把右边的橘子拖 4 个到左边凑成 10，再选出答案。",
           "add", 6, 9, 15, "🍊", "橘子", "6 差 4 个到 10，从 9 里拖 4 个过去，右边剩 5 个。", "6 + 4 = 10，10 + 5 = 15。",
           diff=2, strategy="make-ten", math_check="6+9=15",
           success="6 + 9 = 10 + 5 = 15！", explanation="6 + 9 = 6 + 4 + 5 = 10 + 5 = 15。"),
        MT("NG33-T2", "橘子过桥 5+8", "左边 5 个橘子，右边 8 个橘子。请把右边的橘子拖 5 个到左边凑成 10，再选出答案。",
           "add", 5, 8, 13, "🍊", "橘子", "5 差 5 个到 10，从 8 里拖 5 个过去，右边剩 3 个。", "5 + 5 = 10，10 + 3 = 13。",
           diff=2, strategy="make-ten", math_check="5+8=13",
           success="5 + 8 = 10 + 3 = 13！", explanation="5 + 8 = 5 + 5 + 3 = 10 + 3 = 13。"),
        CL("NG33-T3", "变化密码锁", "4 + 9 的结果是几？请拨出密码。",
           13, 2, "4 差 6 到 10，9 拆成 6 和 3，10 + 3 = 13。", "把 9 拆成 6 和 3，4 + 6 = 10。",
           diff=2, strategy="make-ten", math_check="4+9=13", success="密码 13，桥面恢复平稳！", explanation="4 + 9 = 4 + 6 + 3 = 10 + 3 = 13。"),
        C("NG33-T4", "9 + 9 等于几", "算一算：9 + 9 = ?",
          ten_frame(9, 9),
          [opt("17", "17", why="少数了 1"), opt("18", "18"), opt("19", "19", why="多数了 1")],
          ["18"], "9 差 1 到 10，另一个 9 拆成 1 和 8，10 + 8 = 18。", "先凑十，再加剩下的 8。",
          diff=2, strategy="make-ten", math_check="9+9=18", success="9 + 9 = 18！", explanation="9 + 9 = 9 + 1 + 8 = 10 + 8 = 18。"),
        C("NG33-T5", "得数是 13 的算式", "下面哪些进位加法算式的结果等于 13？",
          clue_cards(["可以用凑十法算", "得数是 13"]),
          [opt("a", "9 + 4"), opt("b", "8 + 5"), opt("c", "7 + 6"), opt("d", "6 + 6", why="6+6=12")],
          ["a", "b", "c"], "9+4=13，8+5=13，7+6=13；6+6=12。", "每个都用凑十法算一算。",
          diff=3, strategy="make-ten", math_check="9+4=13", transfer=True,
          multi_note="得数相同的算式可以有很多个。",
          success="三个得数为 13 的算式全找到了！", explanation="9 + 4 = 13，8 + 5 = 13，7 + 6 = 13；6 + 6 = 12。"),
    ]
)
add_lesson(
    "bridge", 4, "退位减法入门", "13-5、14-6",
    "走过加法桥，来到退位减法桥！个位不够减时，可以先把散着的拿走，再从 10 里面拿。",
    "通过动手拿走理解退位减法“先减个位、再拆十”的过程，能计算 13-5、14-6、12-4。",
    [
        MT("NG34-T1", "小鱼游走 13-5", "鱼缸里有 13 条小鱼（10 条一组和 3 条散的），游走 5 条。请把游走的 5 条拖到“游走”盘，再选出还剩几条。",
           "subtract", 10, 3, 13, "🐟", "小鱼", "先拿走散的 3 条，再从 10 条里拿 2 条。", "13 - 3 = 10，10 - 2 = 8。",
           subtract=5, diff=2, strategy="make-ten", math_check="13-5=8",
           success="13 - 5 = 13 - 3 - 2 = 10 - 2 = 8！", explanation="把 5 拆成 3 和 2：13 - 3 = 10，10 - 2 = 8。"),
        NJ("NG34-T2", "从 13 往左跳 5 格", "小青蛙从 13 出发，向左跳 5 格，会到几？",
           13, -5, "🐸", "13 先退 3 格到 10，再退 2 格到 8。", "13 - 3 = 10，10 - 2 = 8。",
           diff=2, strategy="decompose", math_check="13-5=8", success="小青蛙跳到了 8！", explanation="13 - 5 = 8。"),
        C("NG34-T3", "分两步减", "13 - 3 - 2 = ?",
          number_line_visual(0, 20, highlight=13),
          [opt("7", "7", why="多减了 1"), opt("8", "8"), opt("9", "9", why="少减了 1")],
          ["8"], "先算 13 - 3 = 10，再算 10 - 2 = 8。", "一步一步减：13→10→8。",
          diff=2, strategy="decompose", math_check="13-3-2=8", success="13 - 3 - 2 = 8！", explanation="13 - 3 = 10，10 - 2 = 8。"),
        C("NG34-T4", "14 - 6 等于几", "算一算：14 - 6 = ?",
          part_whole(14, 6, "?"),
          [opt("7", "7", why="少数了 1"), opt("8", "8"), opt("9", "9", why="多数了 1")],
          ["8"], "14 先减 4 到 10，再减 2 到 8。", "把 6 拆成 4 和 2：14 - 4 = 10，10 - 2 = 8。",
          diff=2, strategy="decompose", math_check="14-6=8", success="14 - 6 = 8！", explanation="14 - 6 = 14 - 4 - 2 = 10 - 2 = 8。"),
        MT("NG34-T5", "小鱼游走 12-4", "鱼缸里有 12 条小鱼（10 条一组和 2 条散的），游走 4 条。请把游走的鱼拖到“游走”盘，再选出还剩几条。",
           "subtract", 10, 2, 12, "🐟", "小鱼", "先拿走散的 2 条，再从 10 条里拿 2 条。", "12 - 2 = 10，10 - 2 = 8。",
           subtract=4, diff=2, strategy="make-ten", math_check="12-4=8", transfer=True,
           success="12 - 4 = 10 - 2 = 8！", explanation="12 - 4 = 12 - 2 - 2 = 10 - 2 = 8。"),
    ]
)
add_lesson(
    "bridge", 5, "退位减法进阶", "15-8、16-7",
    "退位减法桥的后半段更考验勇气：15-8 和 16-7 该怎样分步拿？先拿散着的，再从十里拿。",
    "熟练计算 15-8、16-7、17-9 等退位减法，并能说出“先减到 10，再继续减”的过程。",
    [
        MT("NG35-T1", "玩具送出 15-8", "架子有 15 件玩具（10 件一盒和 5 件散的），要送出 8 件。请把送出的玩具拖到盘里，再选出还剩几件。",
           "subtract", 10, 5, 15, "🧸", "玩具", "先拿走散的 5 件，再从 10 件里拿 3 件。", "15 - 5 = 10，10 - 3 = 7。",
           subtract=8, diff=2, strategy="make-ten", math_check="15-8=7",
           success="15 - 8 = 15 - 5 - 3 = 10 - 3 = 7！", explanation="把 8 拆成 5 和 3：15 - 5 = 10，10 - 3 = 7。"),
        MT("NG35-T2", "玩具送出 16-7", "架子有 16 件玩具（10 件一盒和 6 件散的），要送出 7 件。请拖到盘里并选出还剩几件。",
           "subtract", 10, 6, 16, "🧸", "玩具", "先拿走散的 6 件，再从 10 件里拿 1 件。", "16 - 6 = 10，10 - 1 = 9。",
           subtract=7, diff=2, strategy="make-ten", math_check="16-7=9",
           success="16 - 7 = 10 - 1 = 9！", explanation="把 7 拆成 6 和 1：16 - 6 = 10，10 - 1 = 9。"),
        CL("NG35-T3", "进阶减法密码", "15 - 8 的结果是几？请拨出密码。",
           7, 1, "15 先减 5 到 10，再减 3 到 7。", "15 - 5 = 10，10 - 3 = 7。",
           diff=2, strategy="make-ten", math_check="15-8=7", success="密码 7，桥门打开啦！", explanation="15 - 8 = 15 - 5 - 3 = 10 - 3 = 7。"),
        C("NG35-T4", "17 - 9 等于几", "算一算：17 - 9 = ?",
          part_whole(17, 9, "?"),
          [opt("7", "7", why="少数了 1"), opt("8", "8"), opt("9", "9", why="多数了 1")],
          ["8"], "17 先减 7 到 10，再减 2 到 8。", "把 9 拆成 7 和 2：17 - 7 = 10，10 - 2 = 8。",
          diff=2, strategy="make-ten", math_check="17-9=8", success="17 - 9 = 8！", explanation="17 - 9 = 17 - 7 - 2 = 10 - 2 = 8。"),
        C("NG35-T5", "15-8 的分步方法", "算 15 - 8 时，可以先算 15 - 5 = 10，再算 10 - ? = 7。问号是几？",
          clue_cards(["15 - 8 = 15 - 5 - ?", "先减到 10，再继续减"]),
          [opt("2", "2", why="少数了 1"), opt("3", "3"), opt("4", "4", why="多数了 1")],
          ["3"], "8 拆成 5 和 3，先减 5 到 10，再减 3 到 7。", "15 - 5 = 10，10 - 3 = 7。",
          diff=3, strategy="decompose", math_check="15-5-3=7", transfer=True,
          success="10 - 3 = 7，分步减法真好用！", explanation="15 - 8 = 15 - 5 - 3 = 10 - 3 = 7。"),
    ]
)
add_lesson(
    "bridge", 6, "加减混合", "加减互逆与两步计算",
    "冒险桥的终点站来啦！有时要先加后减，有时要先减后加，看清每一步就能安全过桥。",
    "能计算 20 以内的两步加减混合算式，理解加减互逆关系并仔细检查每一步。",
    [
        C("NG36-T1", "8 + 5 - 3 等于几", "算一算：8 + 5 - 3 = ?",
          clue_cards(["先算 8 + 5 = 13", "再算 13 - 3"]),
          [opt("9", "9", why="第二步算错"), opt("10", "10"), opt("11", "11", why="忘记减 3")],
          ["10"], "先算 8 + 5 = 13，再算 13 - 3 = 10。", "从左到右一步一步算。",
          diff=2, strategy="mixed", math_check="8+5-3=10", success="8 + 5 - 3 = 10！", explanation="8 + 5 = 13，13 - 3 = 10。"),
        CL("NG36-T2", "混合密码锁", "12 - 4 + 6 的结果是几？请拨出密码。",
           14, 2, "先算 12 - 4 = 8，再算 8 + 6 = 14。", "从左往右，先减后加。",
           diff=2, strategy="mixed", math_check="12-4+6=14", success="密码 14，终点桥门打开！", explanation="12 - 4 = 8，8 + 6 = 14。"),
        C("NG36-T3", "15 - 8 + 2 等于几", "算一算：15 - 8 + 2 = ?",
          clue_cards(["先算 15 - 8 = 7", "再算 7 + 2"]),
          [opt("8", "8", why="少数了 1"), opt("9", "9"), opt("10", "10", why="多数了 1")],
          ["9"], "先算 15 - 8 = 7，再算 7 + 2 = 9。", "一步一步检查。",
          diff=3, strategy="mixed", math_check="15-8+2=9", success="15 - 8 + 2 = 9！", explanation="15 - 8 = 7，7 + 2 = 9。"),
        C("NG36-T4", "6 + 7 - 5 等于几", "算一算：6 + 7 - 5 = ?",
          clue_cards(["先算 6 + 7 = 13", "再算 13 - 5"]),
          [opt("7", "7", why="少数了 1"), opt("8", "8"), opt("9", "9", why="多数了 1")],
          ["8"], "6 + 7 = 13，13 - 5 = 8。", "先加后减，别漏掉第二步。",
          diff=2, strategy="mixed", math_check="6+7-5=8", success="6 + 7 - 5 = 8！", explanation="6 + 7 = 13，13 - 5 = 8。"),
        CL("NG36-T5", "最后的过桥密码", "9 + 6 - 8 的结果是几？请拨出密码通过冒险桥。",
           7, 1, "先算 9 + 6 = 15，再算 15 - 8 = 7。", "先加后减，从 15 往回减 8。",
           diff=3, strategy="mixed", math_check="9+6-8=7", transfer=True,
           success="密码 7，你成功通过进退位冒险桥！", explanation="9 + 6 = 15，15 - 8 = 7。"),
    ]
)

# ============================================================
# 07 数字购物街 · 生活里的计算
# ============================================================
add_lesson(
    "shop", 1, "买苹果", "购物加法与找零",
    "数字购物街的水果店开张啦！苹果又红又甜，快带上金币去帮妈妈买水果吧。",
    "在购物情境中运用 20 以内加减法计算总价和找零，理解“一共”和“还剩”。",
    [
        C("NG37-T1", "买苹果和梨一共几元", "苹果 5 元一个，梨 3 元一个。买 1 个苹果和 1 个梨，一共要几元？",
          coin_shop([{"emoji": "🍎", "name": "苹果", "price": 5}, {"emoji": "🍐", "name": "梨", "price": 3}]),
          [opt("7", "7 元", why="少数了 1 元"), opt("8", "8 元"), opt("9", "9 元", why="多数了 1 元")],
          ["8"], "把两样水果的价钱合起来：5 + 3。", "5 元加 3 元，一共 8 元。",
          math_check="5+3=8", success="一共 8 元！", explanation="苹果 5 元，梨 3 元，5 + 3 = 8 元。"),
        CL("NG37-T2", "买苹果找零", "苹果 6 元一个，付了 10 元，应该找回几元？",
           4, 1, "付了 10 元，花掉 6 元，找回 10 - 6。", "从 10 往回数 6 个，还剩 4。",
           visual=coin_shop([{"emoji": "🍎", "name": "苹果", "price": 6}]),
           diff=2, strategy="inverse", math_check="10-6=4", success="密码 4，找回 4 元！", explanation="10 - 6 = 4，所以找回 4 元。"),
        C("NG37-T3", "买 3 个苹果", "每个苹果 5 元，买 3 个苹果一共要几元？",
          coin_shop([{"emoji": "🍎", "name": "苹果", "price": 5}]),
          [opt("12", "12 元", why="少算了一个 5"), opt("15", "15 元"), opt("18", "18 元", why="多算了一个 5")],
          ["15"], "3 个 5 元：5 + 5 = 10，10 + 5 = 15。", "把 3 个苹果的价钱一个一个加起来。",
          diff=2, strategy="decompose", math_check="5+5+5=15", success="3 个苹果一共 15 元！", explanation="5 + 5 + 5 = 15，所以买 3 个苹果要 15 元。"),
        CL("NG37-T4", "买 2 个苹果", "每个苹果 4 元，买 2 个苹果一共要几元？",
           8, 1, "4 元加 4 元等于 8 元。", "4 + 4 = 8。",
           visual=coin_shop([{"emoji": "🍎", "name": "苹果", "price": 4}]),
           diff=1, strategy="decompose", math_check="4+4=8", success="密码 8，一共 8 元！", explanation="4 + 4 = 8，买 2 个苹果要 8 元。"),
        C("NG37-T5", "买水果找回几元", "你有 15 元，买 6 元的苹果和 4 元的梨，还剩几元？",
          coin_shop([{"emoji": "🍎", "name": "苹果", "price": 6}, {"emoji": "🍐", "name": "梨", "price": 4}]),
          [opt("4", "4 元", why="少数了 1 元"), opt("5", "5 元"), opt("6", "6 元", why="多数了 1 元")],
          ["5"], "先算一共花了 6 + 4 = 10 元，再算 15 - 10 = 5 元。", "两步计算：先求花掉多少，再求还剩多少。",
          diff=3, strategy="mixed", math_check="15-6-4=5", transfer=True,
          success="还剩 5 元！", explanation="6 + 4 = 10，15 - 10 = 5，还剩 5 元。"),
    ]
)
add_lesson(
    "shop", 2, "买玩具", "15 金币买玩具",
    "玩具店里有可爱的玩具熊和小汽车，熊猫老板说：看清楚价格，算对钱才能把玩具带回家。",
    "在 20 以内购物情境中练习加法和减法，理解“总价”“剩余”和“正好花完”。",
    [
        C("NG38-T1", "玩具熊和小汽车一共几元", "玩具熊 8 元，小汽车 7 元。两样各买一个，一共要几元？",
          coin_shop([{"emoji": "🧸", "name": "玩具熊", "price": 8}, {"emoji": "🚗", "name": "小汽车", "price": 7}]),
          [opt("14", "14 元", why="少数了 1 元"), opt("15", "15 元"), opt("16", "16 元", why="多数了 1 元")],
          ["15"], "8 加 7：把 7 拆成 2 和 5，8 + 2 = 10，10 + 5 = 15。", "用凑十法算更快。",
          diff=2, strategy="make-ten", math_check="8+7=15", success="一共 15 元！", explanation="8 + 7 = 8 + 2 + 5 = 10 + 5 = 15 元。"),
        CL("NG38-T2", "15 金币买 6 金币玩具", "你有 15 金币，买了一个 6 金币的玩具，还剩几金币？",
           9, 1, "15 先减 5 到 10，再减 1 到 9。", "15 - 6 = 9。",
           visual=coin_shop([{"emoji": "🧸", "name": "玩具", "price": 6}]),
           diff=2, strategy="decompose", math_check="15-6=9", success="密码 9，还剩 9 金币！", explanation="15 - 6 = 15 - 5 - 1 = 10 - 1 = 9。"),
        C("NG38-T3", "13 元买 9 元汽车", "你带了 13 元，买了一辆 9 元的小汽车，还剩几元？",
          coin_shop([{"emoji": "🚗", "name": "小汽车", "price": 9}]),
          [opt("3", "3 元", why="少数了 1 元"), opt("4", "4 元"), opt("5", "5 元", why="多数了 1 元")],
          ["4"], "13 先减 3 到 10，再减 6 到 4。", "13 - 9 = 13 - 3 - 6 = 4。",
          diff=2, strategy="decompose", math_check="13-9=4", success="还剩 4 元！", explanation="13 - 9 = 13 - 3 - 6 = 10 - 6 = 4。"),
        C("NG38-T4", "15 元正好买哪两样", "玩具熊 8 元，小汽车 7 元。用 15 元正好花完，应该怎样买？",
          coin_shop([{"emoji": "🧸", "name": "玩具熊", "price": 8}, {"emoji": "🚗", "name": "小汽车", "price": 7}]),
          [opt("both", "买一个玩具熊和一辆小汽车"), opt("bears", "买两个玩具熊", why="8+8=16，超过 15"),
           opt("cars", "买两辆小汽车", why="7+7=14，还剩 1 元")],
          ["both"], "8 + 7 = 15，正好花完。", "算一算每种的价钱，看哪个等于 15。",
          diff=2, strategy="make-ten", math_check="8+7=15", success="正好 15 元花完！", explanation="8 + 7 = 15，买一个玩具熊和一辆小汽车正好花完 15 元。"),
        C("NG38-T5", "气球和皮球一共几元", "气球 5 元，皮球 6 元，各买一个一共要几元？",
          coin_shop([{"emoji": "🎈", "name": "气球", "price": 5}, {"emoji": "⚽", "name": "皮球", "price": 6}]),
          [opt("10", "10 元", why="少数了 1 元"), opt("11", "11 元"), opt("12", "12 元", why="多数了 1 元")],
          ["11"], "5 + 6 = 11。", "从 5 接着数 6 个。",
          diff=2, math_check="5+6=11", transfer=True, success="一共 11 元！", explanation="5 + 6 = 11 元。"),
    ]
)
add_lesson(
    "shop", 3, "生日派对", "“又来了”与“走了”",
    "今天是小熊的生日！派对上小朋友来来去去，桌上的果汁和蛋糕也要算清楚数量。",
    "能在生活情境中区分“又来（加法）”和“走了（减法）”，解决简单的两步加减问题。",
    [
        NJ("NG39-T1", "又来了 5 位小朋友", "生日会原来有 8 位小朋友，又来了 5 位。小青蛙从 8 向右跳 5 格，看看一共有几位？",
           8, 5, "🐸", "从 8 向右跳 5 格：9、10、11、12、13。", "先跳到 10，再跳 3 格到 13。",
           diff=2, strategy="make-ten", math_check="8+5=13", success="一共有 13 位小朋友！", explanation="8 + 5 = 8 + 2 + 3 = 10 + 3 = 13。"),
        C("NG39-T2", "生日会一共有几位", "生日会上原来有 8 位小朋友，又来了 5 位，现在一共有几位？",
          apple_groups(8, 5, "👦"),
          [opt("12", "12 位", why="少数了 1 位"), opt("13", "13 位"), opt("14", "14 位", why="多数了 1 位")],
          ["13"], "8 差 2 到 10，5 拆成 2 和 3，10 + 3 = 13。", "先凑十，再加剩下的 3。",
          diff=2, strategy="make-ten", math_check="8+5=13", success="现在有 13 位小朋友！", explanation="8 + 5 = 8 + 2 + 3 = 10 + 3 = 13。"),
        Q("NG39-T3", "给果汁补到 13 杯", "桌上摆了 7 杯果汁，又来了 6 位小朋友。请把果汁杯数变成 13 杯。",
          "adjust-count", "🧃", "果汁", 18, [bucket("table", "桌上（目标 13 杯）", "🍹", 13)],
          "7 杯再添 6 杯：8、9、10、11、12、13。", "从 7 接着数 6 个数。",
          initial=7, target=13, diff=2, strategy="make-ten", math_check="7+6=13",
          success="13 杯果汁准备好啦！", explanation="7 + 6 = 7 + 3 + 3 = 10 + 3 = 13。"),
        C("NG39-T4", "走了 4 位还剩几位", "生日会原来有 13 位小朋友，后来有 4 位回家了，还剩几位？",
          part_whole(13, 4, "?"),
          [opt("8", "8 位", why="少数了 1 位"), opt("9", "9 位"), opt("10", "10 位", why="多数了 1 位")],
          ["9"], "13 先减 3 到 10，再减 1 到 9。", "把 4 拆成 3 和 1：13 - 3 = 10，10 - 1 = 9。",
          diff=2, strategy="decompose", math_check="13-4=9", success="还剩 9 位小朋友！", explanation="13 - 4 = 13 - 3 - 1 = 10 - 1 = 9。"),
        C("NG39-T5", "来了又走还剩几位", "原来有 8 位小朋友，又来了 5 位，后来有 6 位回家了，现在有几位？",
          clue_cards(["原来 8 位", "又来了 5 位", "后来走了 6 位"]),
          [opt("6", "6 位", why="多减了 1 位"), opt("7", "7 位"), opt("8", "8 位", why="少减了 1 位")],
          ["7"], "先算 8 + 5 = 13，再算 13 - 6 = 7。", "分两步：先求来了以后一共几位，再求走了以后还剩几位。",
          diff=3, strategy="mixed", math_check="8+5-6=7", transfer=True,
          success="现在有 7 位小朋友！", explanation="8 + 5 = 13，13 - 6 = 7。"),
    ]
)
add_lesson(
    "shop", 4, "分糖果", "平均分与部分",
    "生日会上有一大袋糖果，要分给小朋友们。每人分得一样多，或者分成两份，该怎么分？",
    "在分糖果情境中体验平均分和按份分，理解部分与整体的关系。",
    [
        Q("NG40-T1", "15 颗糖分给两个小朋友", "15 颗糖果要分给两个小朋友：哥哥 8 颗，弟弟 7 颗。请把糖果分好。",
          "distribute-exact", "🍬", "糖果", 15,
          [bucket("bro", "哥哥（8 颗）", "👦", 8), bucket("bro2", "弟弟（7 颗）", "👦", 7)],
          "先给哥哥 8 颗，剩下的 7 颗给弟弟。", "8 + 7 = 15。",
          diff=2, math_check="8+7=15", success="15 颗糖分好啦！", explanation="8 颗和 7 颗合起来是 15 颗，8 + 7 = 15。"),
        Q("NG40-T2", "15 颗糖平均分给 3 人", "15 颗糖平均分给 3 个小朋友，每人要一样多。请把糖果分好。",
          "distribute-exact", "🍬", "糖果", 15,
          [bucket("p1", "小朋友 1（5 颗）", "👦", 5), bucket("p2", "小朋友 2（5 颗）", "👦", 5), bucket("p3", "小朋友 3（5 颗）", "👦", 5)],
          "每人先分 1 颗，再分 1 颗……最后每人正好 5 颗。", "5 + 5 + 5 = 15。",
          diff=2, strategy="decompose", math_check="5+5+5=15",
          success="每人 5 颗，分得一样多！", explanation="15 颗糖平均分给 3 人，每人 5 颗，5 + 5 + 5 = 15。"),
        C("NG40-T3", "15 颗糖哥哥拿 9 颗", "15 颗糖，哥哥拿了 9 颗，弟弟拿几颗？",
          part_whole(15, 9, "?"),
          [opt("5", "5 颗", why="少数了 1 颗"), opt("6", "6 颗"), opt("7", "7 颗", why="多数了 1 颗")],
          ["6"], "15 先减 5 到 10，再减 4 到 6。", "15 - 9 = 6。",
          diff=2, strategy="decompose", math_check="15-9=6", success="弟弟拿 6 颗！", explanation="15 - 9 = 15 - 5 - 4 = 10 - 4 = 6。"),
        CL("NG40-T4", "12 颗糖平均分给 2 人", "12 颗糖平均分给 2 个小朋友，每人分几颗？",
           6, 1, "6 + 6 = 12，两个 6 合起来正好 12。", "试着把 12 分成两个一样大的数。",
           diff=2, strategy="decompose", math_check="6+6=12", success="密码 6，每人 6 颗！", explanation="12 可以平均分成 6 和 6，6 + 6 = 12。"),
        Q("NG40-T5", "16 颗糖平均分给 2 人", "16 颗糖平均分给 2 个小朋友，每人要一样多。请把糖果分好。",
          "distribute-exact", "🍬", "糖果", 16,
          [bucket("p1", "小朋友 1（8 颗）", "👦", 8), bucket("p2", "小朋友 2（8 颗）", "👦", 8)],
          "先给每人 8 颗，看看是不是一样多。", "8 + 8 = 16。",
          diff=2, strategy="decompose", math_check="8+8=16", transfer=True,
          success="每人 8 颗，一样多！", explanation="16 颗糖平均分给 2 人，每人 8 颗，8 + 8 = 16。"),
    ]
)
add_lesson(
    "shop", 5, "超市购物", "多步购物计算",
    "超市里商品琳琅满目：牛奶、面包、果汁和饼干。推着购物车，算清每一笔账吧。",
    "能在超市购物情境中解决多步加减问题，理解算式可以表达同一笔生意的不同算法。",
    [
        C("NG41-T1", "牛奶和面包一共几元", "牛奶 6 元，面包 4 元。买 1 瓶牛奶和 1 个面包一共要几元？",
          coin_shop([{"emoji": "🥛", "name": "牛奶", "price": 6}, {"emoji": "🍞", "name": "面包", "price": 4}]),
          [opt("9", "9 元", why="少数了 1 元"), opt("10", "10 元"), opt("11", "11 元", why="多数了 1 元")],
          ["10"], "6 + 4 = 10。", "把 6 和 4 合起来正好满十。",
          math_check="6+4=10", success="一共 10 元！", explanation="6 + 4 = 10 元。"),
        CL("NG41-T2", "20 元买 8 元面包", "你带了 20 元，买了 8 元的面包，还剩几元？",
           12, 2, "从 20 往回数 8 个：19、18、17、16、15、14、13、12。也可以想 8 + 12 = 20。", "20 - 8 = 12。",
           visual=coin_shop([{"emoji": "🍞", "name": "面包", "price": 8}]),
           diff=2, strategy="decompose", math_check="20-8=12", success="密码 12，还剩 12 元！", explanation="20 - 8 = 12，还剩 12 元。"),
        C("NG41-T3", "买牛奶和果汁找回几元", "牛奶 6 元，果汁 5 元。带 20 元买了这两样，应找回几元？",
          coin_shop([{"emoji": "🥛", "name": "牛奶", "price": 6}, {"emoji": "🧃", "name": "果汁", "price": 5}]),
          [opt("8", "8 元", why="少数了 1 元"), opt("9", "9 元"), opt("10", "10 元", why="多数了 1 元")],
          ["9"], "先算一共花 6 + 5 = 11 元，再算 20 - 11 = 9 元。", "两步计算：先求总价，再求找零。",
          diff=3, strategy="mixed", math_check="20-11=9", success="找回 9 元！", explanation="6 + 5 = 11，20 - 11 = 9，所以找回 9 元。"),
        C("NG41-T4", "买牛奶和果汁的算式", "牛奶 5 元，果汁 3 元。下面哪些算式算的是它们的总价？",
          coin_shop([{"emoji": "🥛", "name": "牛奶", "price": 5}, {"emoji": "🧃", "name": "果汁", "price": 3}]),
          [opt("a", "5 + 3"), opt("b", "3 + 5"), opt("c", "5 - 3", why="这是求相差多少钱"), opt("d", "8 - 5", why="这是已知总数求另一部分")],
          ["a", "b"], "求一共多少钱，把两样价钱合起来：5 + 3 或 3 + 5。", "交换两个数的位置，和不变。",
          diff=2, math_check="5+3=8", multi_note="把两部分合起来，算式可以交换位置，答案都对。",
          success="两种算式都表示总价 8 元！", explanation="5 + 3 = 8，3 + 5 = 8，交换加数位置和不变。"),
        C("NG41-T5", "买牛奶和饼干找回几元", "牛奶 6 元，饼干 7 元。付了 15 元，应找回几元？",
          coin_shop([{"emoji": "🥛", "name": "牛奶", "price": 6}, {"emoji": "🍪", "name": "饼干", "price": 7}]),
          [opt("1", "1 元", why="少数了 1 元"), opt("2", "2 元"), opt("3", "3 元", why="多数了 1 元")],
          ["2"], "先算 6 + 7 = 13 元，再算 15 - 13 = 2 元。", "先求一共花了多少，再求剩下多少。",
          diff=3, strategy="mixed", math_check="15-6-7=2", transfer=True,
          success="找回 2 元！", explanation="6 + 7 = 13，15 - 13 = 2，所以找回 2 元。"),
    ]
)
add_lesson(
    "shop", 6, "送货员", "路线与生活计算",
    "熊猫送货员接到订单啦！它要把包裹送到不同的家，还要算清今天送了多少件快递。",
    "在送货路线中练习方向规划，并解决 20 以内加减法的送货数量问题。",
    [
        GP("NG42-T1", "把包裹送到第一户", "小货车要从左下角出发，绕开障碍，把包裹送到右上角的小屋。请走最短路哦！",
           4, 4, (3, 0), (0, 3), "🚚", "🏠",
           [(1, 1, "🪨"), (2, 2, "🪨")],
           "先往上走，再绕过石头往右走。", "点方向键，避开石头，找到最短路线。",
           diff=2,
           success="包裹顺利送达第一户！", explanation="绕开两块石头，走到终点小屋，路线畅通。"),
        C("NG42-T2", "上午和下午一共送几件", "快递员上午送了 9 件快递，下午送了 6 件，一天一共送了几件？",
          clue_cards(["上午 9 件", "下午 6 件"]),
          [opt("14", "14 件", why="少数了 1 件"), opt("15", "15 件"), opt("16", "16 件", why="多数了 1 件")],
          ["15"], "9 再添 1 件到 10，6 拆成 1 和 5，10 + 5 = 15。", "先凑十，再加剩下的 5。",
          diff=2, strategy="make-ten", math_check="9+6=15", success="一天一共送了 15 件！", explanation="9 + 6 = 9 + 1 + 5 = 10 + 5 = 15。"),
        CL("NG42-T3", "还剩几件没送", "今天有 16 件快递，已经送完 7 件，还剩几件？",
           9, 1, "16 先减 6 到 10，再减 1 到 9。", "16 - 7 = 9。",
           diff=2, strategy="decompose", math_check="16-7=9", success="密码 9，还剩 9 件！", explanation="16 - 7 = 16 - 6 - 1 = 10 - 1 = 9。"),
        C("NG42-T4", "两栋楼相差几层", "13 号楼和 8 号楼相差几层？",
          clue_cards(["求两栋楼相差多少", "用大数减小数"]),
          [opt("4", "4 层", why="少数了 1 层"), opt("5", "5 层"), opt("6", "6 层", why="多数了 1 层")],
          ["5"], "13 - 8：先算 13 - 3 = 10，再算 10 - 5 = 5。", "把 8 拆成 3 和 5：13 - 3 = 10，10 - 5 = 5。",
          diff=2, strategy="decompose", math_check="13-8=5", success="两栋楼相差 5 层！", explanation="13 - 8 = 13 - 3 - 5 = 10 - 5 = 5。"),
        GP("NG42-T5", "把最后一份快递送完", "还有一份快递要送！小货车从起点出发，先经过路上的星星，再到终点小屋。请走最短路。",
           4, 4, (3, 0), (0, 3), "🚚", "🏠",
           [(1, 1, "🪨"), (2, 1, "🪨"), (2, 2, "🪨")],
           "先沿着最下面走到右边，再往上走到顶，最后向右到小屋。", "路线：右、右、右、上、上、上。",
           diff=2, must_collect=[(3, 2, "⭐")], transfer=True,
           success="最后一份快递也送达啦！", explanation="先经过星星，再绕开石头走到终点，路线最短。"),
    ]
)

# ============================================================
# 08 数字挑战岛 · 综合与开放
# ============================================================
add_lesson(
    "challenge", 1, "宝箱密码", "综合算式解锁",
    "欢迎来到数字挑战岛！沙滩上有一个带密码锁的宝箱，只有算对算式才能打开它。",
    "综合运用 20 以内加减法破解密码，理解加减法之间的关系。",
    [
        CL("NG43-T1", "第一把密码锁", "宝箱密码是 8 + 7 的结果，请拨出密码。",
           15, 2, "8 差 2 到 10，7 拆成 2 和 5，10 + 5 = 15。", "先凑十，再加剩下的 5。",
           diff=2, strategy="make-ten", math_check="8+7=15", success="密码 15，宝箱第一层打开！", explanation="8 + 7 = 8 + 2 + 5 = 10 + 5 = 15。"),
        CL("NG43-T2", "第二把密码锁", "宝箱密码是 14 - 6 的结果，请拨出密码。",
           8, 1, "14 先减 4 到 10，再减 2 到 8。", "14 - 4 = 10，10 - 2 = 8。",
           diff=2, strategy="decompose", math_check="14-6=8", success="密码 8，宝箱第二层打开！", explanation="14 - 6 = 14 - 4 - 2 = 10 - 2 = 8。"),
        C("NG43-T3", "宝箱里的宝石", "宝箱里一共有 17 颗宝石，其中 9 颗在左边，右边有几颗？",
          part_whole(17, 9, "?"),
          [opt("7", "7 颗", why="少数了 1 颗"), opt("8", "8 颗"), opt("9", "9 颗", why="多数了 1 颗")],
          ["8"], "17 先减 7 到 10，再减 2 到 8。", "17 - 9 = 8。",
          diff=2, strategy="decompose", math_check="17-9=8", success="右边有 8 颗宝石！", explanation="17 - 9 = 17 - 7 - 2 = 10 - 2 = 8。"),
        C("NG43-T4", "哪些数合起来是 15", "下面哪些数对合起来等于 15？",
          clue_cards(["把每组两个数相加", "和要等于 15"]),
          [opt("a", "7 和 8"), opt("b", "9 和 6"), opt("c", "10 和 4", why="10+4=14"), opt("d", "12 和 3")],
          ["a", "b", "d"], "7+8=15，9+6=15，12+3=15；10+4=14。", "逐组算一算。",
          diff=2, strategy="decompose", math_check="7+8=15", multi_note="合起来是 15 的数对都可以。",
          success="三组数对全找到啦！", explanation="7 + 8 = 15，9 + 6 = 15，12 + 3 = 15；10 + 4 = 14。"),
        CL("NG43-T5", "宝箱最终密码", "最终密码比 10 多 6，它是多少？",
           16, 2, "比 10 多 6，就是 10 + 6 = 16。", "10 再添 6 个一就是 16。",
           diff=2, strategy="inverse", math_check="10+6=16", transfer=True,
           success="密码 16，宝箱全部打开啦！", explanation="比 10 多 6 的数是 10 + 6 = 16。"),
    ]
)
add_lesson(
    "challenge", 2, "神秘数字", "缺数与逆向思考",
    "挑战岛上的石碑刻着神秘数字，有的数字藏起来了，需要你倒过来想一想。",
    "能解决“已知和与一个加数求另一个加数”“已知差与被减数求未知数”等逆向问题。",
    [
        C("NG44-T1", "什么数加 7 等于 15", "? + 7 = 15，问号里应该是几？",
          part_whole(15, "?", 7),
          [opt("7", "7", why="以为两个数一样"), opt("8", "8"), opt("9", "9", why="多数了 1")],
          ["8"], "从 7 数到 15，还要数 8 个数。", "15 - 7 = 8。",
          diff=2, strategy="inverse", math_check="8+7=15", success="问号里是 8！", explanation="15 - 7 = 8，所以 8 + 7 = 15。"),
        CL("NG44-T2", "13 减几等于 5", "13 - ? = 5，问号里的数是几？",
           8, 1, "13 先减 3 到 10，5 和 3 合起来是 8。", "13 - 5 = 8。",
           diff=3, strategy="inverse", math_check="13-8=5", success="密码 8，13 - 8 = 5！", explanation="13 - 5 = 8，所以 13 - 8 = 5。"),
        C("NG44-T3", "6 加几等于 14", "6 + ? = 14，问号里是几？",
          part_whole(14, 6, "?"),
          [opt("7", "7", why="少数了 1"), opt("8", "8"), opt("9", "9", why="多数了 1")],
          ["8"], "从 6 数到 14：7、8、9、10、11、12、13、14，一共 8 个。", "14 - 6 = 8。",
          diff=2, strategy="inverse", math_check="6+8=14", success="问号里是 8！", explanation="14 - 6 = 8，所以 6 + 8 = 14。"),
        CL("NG44-T4", "什么数减 4 等于 9", "? - 4 = 9，神秘数字是几？",
           13, 2, "一个数拿走 4 还剩 9，把它加回来：9 + 4 = 13。", "9 + 4 = 13。",
           diff=3, strategy="inverse", math_check="13-4=9", success="密码 13，神秘数字找到啦！", explanation="9 + 4 = 13，所以 13 - 4 = 9。"),
        C("NG44-T5", "一个数加 5 等于 12", "一个数加上 5 等于 12，这个数是几？",
          part_whole(12, "?", 5),
          [opt("6", "6", why="少数了 1"), opt("7", "7"), opt("8", "8", why="多数了 1")],
          ["7"], "12 - 5 = 7，因为 7 + 5 = 12。", "从 5 接着数到 12：用了 7 步。",
          diff=2, strategy="inverse", math_check="7+5=12", transfer=True,
          success="这个数是 7！", explanation="12 - 5 = 7，所以这个数是 7。"),
    ]
)
add_lesson(
    "challenge", 3, "数字迷宫", "路径与计算",
    "挑战岛中央是一座数字迷宫，石头挡路，只有算对门上的算式，才能找到出口。",
    "在迷宫中规划最短路径，并综合运用 20 以内加减法解决门锁算式。",
    [
        GP("NG45-T1", "穿过第一座数字迷宫", "小兔要从左下角走到右上角的奖杯，石头不能走。请走最短路找到出口！",
           5, 5, (4, 0), (0, 4), "🐰", "🏆",
           [(1, 0, "🪨"), (2, 1, "🪨"), (1, 2, "🪨"), (3, 3, "🪨"), (0, 2, "🪨")],
           "先往右走两格，再往上绕过石头，最后走到右上角。", "先看石头位置，再找一条不绕远的路。",
           diff=2, success="小兔走出了数字迷宫！", explanation="避开石头，找到从起点到奖杯的最短路线。"),
        C("NG45-T2", "迷宫第一道门", "第一道门写着 7 + 8，算对才能通过。结果是几？",
          apple_groups(7, 8),
          [opt("14", "14", why="少数了 1"), opt("15", "15"), opt("16", "16", why="多数了 1")],
          ["15"], "7 差 3 到 10，8 拆成 3 和 5，10 + 5 = 15。", "先凑十，再加剩下的 5。",
          diff=2, strategy="make-ten", math_check="7+8=15", success="第一道门打开啦！", explanation="7 + 8 = 7 + 3 + 5 = 10 + 5 = 15。"),
        NJ("NG45-T3", "迷宫跳跳桥", "小青蛙在 9 号石头上，向右跳 8 格过桥，会落在几号？",
           9, 8, "🐸", "9 先跳 1 格到 10，再跳 7 格到 17。", "把 8 拆成 1 和 7：9 + 1 = 10，10 + 7 = 17。",
           diff=2, strategy="make-ten", math_check="9+8=17", success="小青蛙落在了 17 号石头上！", explanation="9 + 8 = 9 + 1 + 7 = 10 + 7 = 17。"),
        C("NG45-T4", "迷宫第二道门", "第二道门写着 15 - 7，结果是几？",
          part_whole(15, 7, "?"),
          [opt("7", "7", why="少数了 1"), opt("8", "8"), opt("9", "9", why="多数了 1")],
          ["8"], "15 先减 5 到 10，7 拆成 5 和 2，10 - 2 = 8。", "15 - 5 = 10，10 - 2 = 8。",
          diff=2, strategy="decompose", math_check="15-7=8", success="第二道门也打开啦！", explanation="15 - 7 = 15 - 5 - 2 = 10 - 2 = 8。"),
        GP("NG45-T5", "带着星星走出迷宫", "最后一座迷宫：先经过星星，再走到右上角的小屋。请走最短路。",
           4, 4, (3, 0), (0, 3), "🐰", "🏠",
           [(1, 1, "🪨"), (2, 1, "🪨"), (2, 2, "🪨")],
           "先沿着最下面走到右边，再向上走到顶，最后向右。", "路线：右、右、右、上、上、上，经过星星。",
           diff=2, must_collect=[(3, 2, "⭐")], transfer=True,
           success="你带着星星走出迷宫啦！", explanation="先收集星星，再走到终点小屋，这是最短路线。"),
    ]
)
add_lesson(
    "challenge", 4, "多种解法", "一题多解",
    "挑战岛上没有唯一的路！同一道题，可以从不同角度思考，也可以写出不同的算式。",
    "体验一题多解，能用不同策略（凑十、接着数、拆分）得到同一结果，并判断多个正确分法。",
    [
        C("NG46-T1", "9 + 6 的多种算法", "计算 9 + 6 = 15，下面哪些想法是正确的？",
          ten_frame(9, 6),
          [opt("a", "把 6 拆成 1 和 5：9 + 1 = 10，10 + 5 = 15"),
           opt("b", "把 9 拆成 4 和 5：5 + 6 = 11，11 + 4 = 15"),
           opt("c", "从 9 接着数 6 个：10、11、12、13、14、15"),
           opt("d", "直接猜一个 12", why="结果是 15，不是 12")],
          ["a", "b", "c"], "每种方法都动手验证一下，看看最后是不是 15。", "凑十、拆数、接着数都能得到 15。",
          diff=3, strategy="make-ten", math_check="9+6=15", multi_note="算对结果的方法不止一种，只要每一步有道理都对。",
          success="你找到了三种有道理的算法！", explanation="9 + 6 = 15：可以拆 6 凑十，可以拆 9 凑十，也可以从 9 接着数 6 个。"),
        C("NG46-T2", "哪些算式结果是 15", "下面哪些算式的结果是 15？",
          clue_cards(["逐个算一算", "得数是 15"]),
          [opt("a", "8 + 7"), opt("b", "9 + 6"), opt("c", "10 + 5"), opt("d", "7 + 7", why="7+7=14")],
          ["a", "b", "c"], "8+7=15，9+6=15，10+5=15；7+7=14。", "用凑十法或直接算。",
          diff=2, strategy="make-ten", math_check="15=8+7", multi_note="同一结果可以由不同算式得到。",
          success="三个得数为 15 的算式全找到了！", explanation="8 + 7 = 15，9 + 6 = 15，10 + 5 = 15；7 + 7 = 14。"),
        Q("NG46-T3", "15 的两种不同分法", "15 颗宝石分成两箱（每箱至少 1 颗），请找出 2 种不同的分法并记录。",
          "decompose-discover", "💎", "宝石", 15,
          [bucket("left", "左宝箱", "🎁"), bucket("right", "右宝箱", "🎁")],
          "试试 10 和 5，再移动 1 颗变成 9 和 6。", "每一组分法合起来都应该是 15。",
          required=2, forbid_zero=True, diff=2, strategy="decompose", math_check="15=7+8",
          success="15 的多种分法找到啦！", explanation="15 可以分成 10 和 5、9 和 6、7 和 8 等，合起来都是 15。"),
        C("NG46-T4", "12 可以怎样分", "下面哪些分法合起来是 12？",
          part_whole(12, "?", "?"),
          [opt("a", "10 和 2"), opt("b", "7 和 5"), opt("c", "6 和 6"), opt("d", "8 和 5", why="8+5=13")],
          ["a", "b", "c"], "10+2=12，7+5=12，6+6=12；8+5=13。", "每组两个数加起来检查。",
          diff=2, strategy="decompose", math_check="12=6+6", multi_note="同一个数可以有多种拆分。",
          success="12 的三种分法都找到啦！", explanation="10 + 2 = 12，7 + 5 = 12，6 + 6 = 12；8 + 5 = 13。"),
        C("NG46-T5", "三种方法得到 13", "下面哪些算式的结果等于 13？",
          clue_cards(["试着用不同方法算", "找结果是 13 的算式"]),
          [opt("a", "9 + 4"), opt("b", "8 + 5"), opt("c", "7 + 6"), opt("d", "10 + 4", why="10+4=14")],
          ["a", "b", "c"], "9+4=13，8+5=13，7+6=13；10+4=14。", "分别用凑十法算一算。",
          diff=3, strategy="make-ten", math_check="13=9+4", transfer=True, multi_note="不同算式可以得到相同结果。",
          success="三种得到 13 的算式你全找到啦！", explanation="9 + 4 = 13，8 + 5 = 13，7 + 6 = 13；10 + 4 = 14。"),
    ]
)
add_lesson(
    "challenge", 5, "数字侦探", "线索与推理",
    "数字侦探事务所接到新案子：神秘数字留下了几条线索，快把它们找出来！",
    "能根据文字线索找出未知数，综合运用加减法和逆向思考解决简单推理问题。",
    [
        C("NG47-T1", "比 10 大 4 的数", "线索：一个数比 10 大 4。它是几？",
          number_line_visual(0, 20, jumpFrom=10, jumpSteps=4, hideTarget=True),
          [opt("13", "13", why="少数了 1"), opt("14", "14"), opt("15", "15", why="多数了 1")],
          ["14"], "比 10 大 4，就是 10 + 4。", "从 10 向右跳 4 格。",
          diff=2, strategy="inverse", math_check="10+4=14", success="神秘数字是 14！", explanation="比 10 大 4 的数是 10 + 4 = 14。"),
        CL("NG47-T2", "加上 6 等于 15", "线索：一个数加上 6 等于 15。它是几？",
           9, 1, "从 6 数到 15，还要数 9 个数。", "15 - 6 = 9。",
           diff=2, strategy="inverse", math_check="9+6=15", success="密码 9，线索连上了！", explanation="15 - 6 = 9，所以这个数是 9。"),
        C("NG47-T3", "减 5 等于 7", "线索：一个数减去 5 等于 7。它是几？",
          part_whole("?", 5, 7),
          [opt("11", "11", why="少数了 1"), opt("12", "12"), opt("13", "13", why="多数了 1")],
          ["12"], "把拿走的 5 加回来：7 + 5 = 12。", "7 + 5 = 12，所以 12 - 5 = 7。",
          diff=2, strategy="inverse", math_check="12-5=7", success="神秘数字是 12！", explanation="7 + 5 = 12，所以 12 - 5 = 7。"),
        C("NG47-T4", "比 8 大 1 的数", "线索：两个数合起来是 16，其中一个数比 8 大 1。另一个数是几？",
          part_whole(16, 9, "?"),
          [opt("6", "6", why="少数了 1"), opt("7", "7"), opt("8", "8", why="多数了 1")],
          ["7"], "比 8 大 1 的数是 9，16 - 9 = 7。", "先找 9，再算 16 - 9 = 7。",
          diff=3, strategy="inverse", math_check="9+7=16", success="另一个数是 7！", explanation="比 8 大 1 的数是 9，16 - 9 = 7，所以另一个数是 7。"),
        C("NG47-T5", "给出了几颗糖", "线索：小明有 14 颗糖，给了小红几颗后还剩 8 颗。小明给了小红几颗？",
          clue_cards(["原来有 14 颗", "还剩 8 颗", "送出去多少颗？"]),
          [opt("5", "5 颗", why="少数了 1 颗"), opt("6", "6 颗"), opt("7", "7 颗", why="多数了 1 颗")],
          ["6"], "送出去的 + 剩下的 = 原来的，所以 14 - 8 = 6。", "14 - 8：先减 4 到 10，再减 4 到 6。",
          diff=3, strategy="inverse", math_check="14-6=8", transfer=True,
          success="小明给了小红 6 颗糖！", explanation="14 - 8 = 6，所以送出去了 6 颗糖。"),
    ]
)
add_lesson(
    "challenge", 6, "小小数学家", "综合与开放创造",
    "恭喜你来到挑战岛的最后一关！今天你就是小小数学家，用自己喜欢的方法解决问题吧。",
    "综合运用 20 以内加减法、凑十、拆分和逆向思考，敢于用多种方法解决问题。",
    [
        C("NG48-T1", "8 + 5 的多种想法", "用不同方法算出 8 + 5 = 13，下面哪些想法是正确的？",
          apple_groups(8, 5),
          [opt("a", "把 5 拆成 2 和 3：8 + 2 = 10，10 + 3 = 13"),
           opt("b", "把 8 拆成 3 和 5：5 + 5 = 10，10 + 3 = 13"),
           opt("c", "把 8 拆成 4 和 4：4 + 5 = 9，9 + 4 = 13"),
           opt("d", "直接写 8 + 5 = 12", why="8+5=13，不是 12")],
          ["a", "b", "c"], "每种方法都实际算一遍，看看最后是不是 13。", "只要每一步算对，最后结果都会是 13。",
          diff=3, strategy="make-ten", math_check="8+5=13", multi_note="凑十的路线不止一条，方法合理都算对。",
          success="你找到了多种有道理的凑十方法！", explanation="8 + 5 = 13：可以把 5 拆成 2 和 3，先让 8 凑十，再加剩下的 3。"),
        Q("NG48-T2", "13 的三种不同分法", "把 13 个苹果分成两堆（每堆至少 1 个），找出 3 种不同的分法并记录。",
          "decompose-discover", "🍎", "苹果", 13,
          [bucket("left", "左边一堆", "🍎"), bucket("right", "右边一堆", "🍎")],
          "试试 6 和 7、5 和 8、4 和 9。", "每记录一种，就移动 1 个苹果到另一堆。",
          required=3, forbid_zero=True, diff=2, strategy="decompose", math_check="13=6+7",
          success="13 的多种分法都发现啦！", explanation="13 可以分成 6 和 7、5 和 8、4 和 9 等，合起来都是 13。"),
        C("NG48-T3", "得数是 18 的算式", "下面哪些算式的结果等于 18？",
          clue_cards(["9 + 9 = 18", "10 + 8 = 18", "8 + 10 = 18"]),
          [opt("a", "9 + 9"), opt("b", "10 + 8"), opt("c", "8 + 10"), opt("d", "7 + 10", why="7+10=17")],
          ["a", "b", "c"], "9+9=18，10+8=18，8+10=18；7+10=17。", "逐题算一算。",
          diff=2, strategy="decompose", math_check="9+9=18", multi_note="结果相同，算式不同，都算对。",
          success="三个得数为 18 的算式全找到啦！", explanation="9 + 9 = 18，10 + 8 = 18，8 + 10 = 18；7 + 10 = 17。"),
        C("NG48-T4", "加减互逆", "小小数学家发现：8 + 7 = 15，那么 15 - 8 = ?",
          part_whole(15, 8, "?"),
          [opt("6", "6", why="少数了 1"), opt("7", "7"), opt("8", "8", why="多数了 1")],
          ["7"], "加法里的和减去一个加数，就等于另一个加数。", "8 + 7 = 15，所以 15 - 8 = 7。",
          diff=2, strategy="inverse", math_check="15-8=7", success="15 - 8 = 7，加减互逆真奇妙！", explanation="因为 8 + 7 = 15，所以 15 - 8 = 7。"),
        C("NG48-T5", "和 12 有关的算式", "请你当小老师：下面哪些算式的结果和 12 有关（结果等于 12）？",
          clue_cards(["先算每个算式", "找出结果等于 12 的"]),
          [opt("a", "6 + 6"), opt("b", "12 - 5", why="12-5=7，不等于 12"), opt("c", "8 + 4"), opt("d", "9 + 4", why="9+4=13")],
          ["a", "c"], "6+6=12，8+4=12；12-5=7，9+4=13。", "每个算式都算一遍再判断。",
          diff=2, strategy="decompose", math_check="8+4=12", transfer=True, multi_note="只要结果等于 12，就是正确的算式。",
          success="小小数学家，你完成了全部挑战！", explanation="6 + 6 = 12，8 + 4 = 12；12 - 5 = 7，9 + 4 = 13。"),
    ]
)


def main():
    assert len(LESSONS) == 48, len(LESSONS)
    ids = [l["id"] for l in LESSONS]
    assert len(ids) == len(set(ids))
    OUT.write_text(json.dumps(LESSONS, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    task_count = sum(len(l["tasks"]) for l in LESSONS)
    print(f"Wrote {len(LESSONS)} lessons / {task_count} tasks -> {OUT}")
    for rid in REGION_INFO:
        ls = [l for l in LESSONS if l["regionId"] == rid]
        ts = [t for l in ls for t in l["tasks"]]
        engines = sorted({t["engine"] for t in ts})
        print(f"  {rid}: {len(ls)} lessons, {len(ts)} tasks, engines={engines}")


if __name__ == "__main__":
    main()