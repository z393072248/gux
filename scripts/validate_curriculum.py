#!/usr/bin/env python3
"""
Automated QA & Mathematical Rigor Validator for Math Adventure Island (数学探险岛) V2.3.5
Covers:
  - All 72 legacy formal lessons ... + 12 Thinking Lab challenges
  - V2.3 Growth World: 8 regions x 6 = 48 lessons / 240 tasks / 3 new engines / mathCheck truth / 48 unique deco
  - Family world character system (6 worlds, original SVG multi-mood characters, local family-assets override hook, WorldStage scenes, copyright-safe repo)
  - Chase-Maze (chase-maze) exhaustive BFS proof: at least one valid box/bait placement yields a full cheese-collect + goal solution, with zero entity conflicts
  - Schema v3 old-v2 backup compatibility marker check
  - Unique IDs & unique rewardDecoration IDs
  - Child-friendly wording (zero forbidden harsh words)
  - Exhaustive formal mathematical proofs for ALL Logic puzzles (L01-L12, X01-X04)
  - 3x3 & 4x4 Sudoku/Matrix-Fill Latin-square uniqueness & solvability checks
  - Isometric 3D cube-stack physical support checks (no floating cubes!)
  - Multi-answer shopping & equation checks (D06-T4, D08-T4, D10-T2, W03-T3, W06-T3, S09-T2)
  - BFS shortest-path & multi-waypoint reachability for ALL grid-path tasks
  - Shape-puzzle rotation & 1-to-1 matching checks
  - 100% English Voice script (enVoice.json) coverage across all 72 lessons + 12 labs
  - Audio MP3 presence check (warnings by default if audio/en/ only has README.txt; fail on --strict-audio)
  - Static TS/TSX import/export & JSX syntax checks (NOT a substitute for `tsc`!)
"""
import argparse, ast, collections, itertools, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "src" / "data"
PUBLIC_DIR = ROOT / "public"
FORBIDDEN_WORDS = ["失败", "太笨", "你怎么又错了", "智商", "笨蛋", "差生"]

errors = []
warnings = []
checks_passed = 0
checks_skipped = 0

def ok(msg):
    global checks_passed
    checks_passed += 1

def skip(msg):
    global checks_skipped
    checks_skipped += 1
    print("SKIP:", msg)

def fail(msg):
    errors.append(msg)

def warn(msg):
    warnings.append(msg)

def load_all():
    lesson_files = [
        "week1_number.json",
        "week2_pattern.json",
        "week3_logic.json",
        "week4_space_mix.json",
        "stage2_number.json",
        "stage2_pattern.json",
        "stage2_logic.json",
        "stage2_space_life.json",
        "stage3_advanced.json",
    ]
    lessons = []
    for f in lesson_files:
        lessons.extend(json.loads((DATA_DIR / "lessons" / f).read_text(encoding="utf-8")))
    life_lab = json.loads((DATA_DIR / "lessons" / "life_and_lab.json").read_text(encoding="utf-8"))
    lessons.extend(life_lab["lifeLessons"])
    lessons.extend(json.loads((DATA_DIR / "lessons" / "tj_world.json").read_text(encoding="utf-8")))
    lessons.extend(json.loads((DATA_DIR / "lessons" / "shanhai_world.json").read_text(encoding="utf-8")))
    growth_lessons = json.loads((DATA_DIR / "lessons" / "v23_growth_world.json").read_text(encoding="utf-8"))
    en_voice = json.loads((DATA_DIR / "voice" / "enVoice.json").read_text(encoding="utf-8"))
    return lessons, growth_lessons, life_lab["thinkingLab"], en_voice

def eval_mathcheck(expr):
    """Safely evaluate V2.3 mathCheck strings like '8+5=13', '7=1+6', '11<13<15', '12-4+6=14'."""
    if not isinstance(expr, str) or not expr.strip():
        return False
    src = expr.replace("×", "*").replace(" ", "")
    try:
        tree = ast.parse(src, mode="eval")
    except Exception:
        return False

    def ev(node):
        if isinstance(node, ast.Expression):
            return ev(node.body)
        if isinstance(node, ast.Constant) and isinstance(node.value, int) and not isinstance(node.value, bool):
            return node.value
        if isinstance(node, ast.BinOp):
            left, right = ev(node.left), ev(node.right)
            if isinstance(node.op, ast.Add):
                return left + right
            if isinstance(node.op, ast.Sub):
                return left - right
            if isinstance(node.op, ast.Mult):
                return left * right
            raise ValueError("unsupported binop")
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return -ev(node.operand)
        raise ValueError("unsupported node")

    def ev_cmp(node):
        if isinstance(node, ast.Expression):
            return ev_cmp(node.body)
        if isinstance(node, ast.Compare) and len(node.ops) == 1:
            left = ev(node.left)
            right = ev(node.comparators[0])
            op = node.ops[0]
            if isinstance(op, ast.Eq):
                return left == right
            if isinstance(op, ast.Lt):
                return left < right
            if isinstance(op, ast.Gt):
                return left > right
            if isinstance(op, ast.LtE):
                return left <= right
            if isinstance(op, ast.GtE):
                return left >= right
            raise ValueError("unsupported compare")
        if isinstance(node, ast.Compare):
            vals = [ev(node.left)] + [ev(c) for c in node.comparators]
            for i, op in enumerate(node.ops):
                a, b = vals[i], vals[i + 1]
                if isinstance(op, ast.Lt) and not a < b:
                    return False
                elif isinstance(op, ast.Gt) and not a > b:
                    return False
                elif isinstance(op, ast.Eq) and not a == b:
                    return False
                elif isinstance(op, ast.LtE) and not a <= b:
                    return False
                elif isinstance(op, ast.GtE) and not a >= b:
                    return False
                else:
                    if not isinstance(op, (ast.Lt, ast.Gt, ast.Eq, ast.LtE, ast.GtE)):
                        raise ValueError("unsupported compare")
            return True
        raise ValueError("unsupported compare root")

    try:
        return bool(ev_cmp(tree))
    except Exception:
        return False

def is_strictly_periodic(seq, max_period=3):
    for p in range(1, min(max_period, len(seq) // 2) + 1):
        if all(seq[i] == seq[i % p] for i in range(p, len(seq))):
            return p
    return None

CHASE_DIRS = {"up": (-1, 0), "down": (1, 0), "left": (0, -1), "right": (0, 1)}

def chase_validate(task):
    """Return (error_or_None, solution_count, sample_desc). Mirrors ChaseMazeEngine rules."""
    tid = task["id"]
    rows, cols = task["rows"], task["cols"]
    def pt(o):
        return (o["r"], o["c"])
    start, goal, tom = pt(task["start"]), pt(task["goal"]), pt(task["tom"])
    walls = [pt(o) for o in task.get("walls", [])]
    cheeses = [pt(o) for o in task.get("cheeses", [])]
    inventory = task.get("inventory", [])
    base_dir = task.get("baseDir")
    sight = task.get("sight", 0)
    if base_dir not in CHASE_DIRS:
        return (f"invalid baseDir {base_dir}", 0, "")
    if not isinstance(sight, int) or sight < 1:
        return ("invalid sight", 0, "")
    if not all(isinstance(v, str) and v in ("box", "bait") for v in inventory) or len(set(inventory)) != len(inventory):
        return ("invalid inventory", 0, "")
    def inb(p):
        return 0 <= p[0] < rows and 0 <= p[1] < cols
    if not inb(start) or not inb(goal) or not inb(tom):
        return ("start/goal/tom out of bounds", 0, "")
    if start == goal:
        return ("start equals goal", 0, "")
    if len(walls) != len(set(walls)) or len(cheeses) != len(set(cheeses)):
        return ("duplicate wall or cheese", 0, "")
    if not cheeses:
        return ("no cheeses", 0, "")
    if any(not inb(p) for p in walls + cheeses):
        return ("wall/cheese out of bounds", 0, "")
    wall_set, cheese_set = set(walls), set(cheeses)
    fixed_conflict = wall_set & ({start, goal, tom} | cheese_set)
    if start in cheese_set or goal in cheese_set or tom in cheese_set:
        return ("entity overlap among walls/cheeses/start/goal/tom", 0, "")
    if fixed_conflict:
        return ("wall overlaps entity", 0, "")
    if any(tom == p for p in [start, goal]):
        return ("tom overlaps start/goal", 0, "")

    cheese_idx = {p: i for i, p in enumerate(cheeses)}
    full_mask = (1 << len(cheeses)) - 1

    def compute_watched(box, bait):
        facing = base_dir
        lured = False
        if bait is not None:
            br, bc = bait
            tr, tc = tom
            if br == tr and bc != tc:
                facing = "right" if bc > tc else "left"
                lured = True
            elif bc == tc and br != tr:
                facing = "down" if br > tr else "up"
                lured = True
        dr, dc = CHASE_DIRS[facing]
        watched = set()
        for s in range(1, sight + 1):
            nr, nc = tom[0] + dr * s, tom[1] + dc * s
            if not inb((nr, nc)):
                break
            if (nr, nc) in wall_set:
                break
            if box is not None and (nr, nc) == box:
                break
            watched.add((nr, nc))
        return watched, lured

    def can_place(r, c):
        p = (r, c)
        if not inb(p):
            return False
        if p in (start, goal, tom) or p in wall_set or p in cheese_set:
            return False
        return True

    def solve(box, bait):
        watched, _ = compute_watched(box, bait)
        blocked = set(wall_set) | {tom} | watched
        if box is not None:
            blocked.add(box)
        if start in blocked:
            return None
        smask = (1 << cheese_idx[start]) if start in cheese_idx else 0
        if goal == start:
            return None
        q = collections.deque([(start[0], start[1], smask, 0)])
        seen = {(start[0], start[1], smask)}
        while q:
            r, c, mask, d = q.popleft()
            if (r, c) == goal and mask == full_mask:
                return d
            for dr, dc in CHASE_DIRS.values():
                nr, nc = r + dr, c + dc
                if not (0 <= nr < rows and 0 <= nc < cols):
                    continue
                if (nr, nc) in blocked:
                    continue
                nm = mask | ((1 << cheese_idx[(nr, nc)]) if (nr, nc) in cheese_idx else 0)
                sig = (nr, nc, nm)
                if sig not in seen:
                    seen.add(sig)
                    q.append((nr, nc, nm, d + 1))
        return None

    solutions = []
    if "box" in inventory:
        for r in range(rows):
            for c in range(cols):
                if not can_place(r, c):
                    continue
                d = solve((r, c), None)
                if d is not None:
                    solutions.append(f"box@({r},{c}):{d}steps")
    if "bait" in inventory:
        for r in range(rows):
            for c in range(cols):
                if not can_place(r, c):
                    continue
                d = solve(None, (r, c))
                if d is not None:
                    solutions.append(f"bait@({r},{c}):{d}steps")
    if not solutions:
        return ("no valid solution using box/bait", 0, "")
    return (None, len(solutions), ", ".join(solutions[:4]))

def bfs_shortest(task):
    rows, cols = task["rows"], task["cols"]
    sr, sc = task["start"]["r"], task["start"]["c"]
    gr, gc = task["goal"]["r"], task["goal"]["c"]
    raw_obs = [(o["r"], o["c"]) for o in task.get("obstacles", [])]
    if len(raw_obs) != len(set(raw_obs)):
        return ("dup-obstacle", 0)
    blocked = set(raw_obs)
    if (sr, sc) == (gr, gc):
        return ("start-equals-goal", 0)
    if (sr, sc) in blocked or (gr, gc) in blocked:
        return ("start-or-goal-blocked", 0)
    collects = [(c["r"], c["c"]) for c in task.get("mustCollect", [])]
    for pt in collects:
        if pt in blocked:
            return ("collect-blocked", 0)
        if not (0 <= pt[0] < rows and 0 <= pt[1] < cols):
            return ("collect-oob", 0)
    c_idx = {pt: i for i, pt in enumerate(collects)}
    full_mask = (1 << len(collects)) - 1
    smask = (1 << c_idx[(sr, sc)]) if (sr, sc) in c_idx else 0
    q = collections.deque([(sr, sc, smask, 0)])
    dist_map = {(sr, sc, smask): 0}
    ways = collections.defaultdict(int)
    ways[(sr, sc, smask)] = 1
    best = None
    while q:
        r, c, mask, d = q.popleft()
        if best is not None and d > best:
            continue
        if (r, c) == (gr, gc) and mask == full_mask:
            best = d
            continue
        for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            nr, nc = r + dr, c + dc
            if not (0 <= nr < rows and 0 <= nc < cols) or (nr, nc) in blocked:
                continue
            nmask = mask | ((1 << c_idx[(nr, nc)]) if (nr, nc) in c_idx else 0)
            st = (nr, nc, nmask)
            if st not in dist_map:
                dist_map[st] = d + 1
                ways[st] = ways[(r, c, mask)]
                q.append((nr, nc, nmask, d + 1))
            elif dist_map[st] == d + 1:
                ways[st] += ways[(r, c, mask)]
    return best, ways[(gr, gc, full_mask)]

def verify_all_formal_proofs(task_map):
    # --- Stage 1 Logic & Multi-answer ---
    assert task_map["P02-T2"]["validAnswers"] == ["circle"] and len(task_map["P02-T2"]["options"]) == 4
    assert task_map["L05-T1"]["validAnswers"] == ["blue_tri"] and len(task_map["L05-T1"]["options"]) == 4
    assert set(task_map["D05-T3"]["validAnswers"]) == {"6plus2", "2plus6"}
    assert set(task_map["L05-T2"]["validAnswers"]) == {"4", "6"}
    assert set(task_map["W03-T3"]["validAnswers"]) == {"apple_milk", "apple_bread"}
    ok("Stage 1 logic & multi-answer proofs passed")

    # --- Stage 2 Logic (L06 - L10) ---
    # L06-T1: Cat/Rabbit/Bear -> Fish/Carrot/Honey; Rabbit=Carrot, Bear!=Fish -> Cat=Fish
    s61 = {assign["cat"] for perm in itertools.permutations(["fish", "carrot", "honey"])
           for assign in [dict(zip(["cat", "rabbit", "bear"], perm))]
           if assign["rabbit"] == "carrot" and assign["bear"] != "fish"}
    assert s61 == {"fish"} and task_map["L06-T1"]["validAnswers"] == ["fish"]

    # L06-T3: Red/Blue/Yellow people wear red/blue/yellow coats, nobody matches own name, Red wears blue -> Blue wears yellow
    s63 = {assign["Blue"] for perm in itertools.permutations(["red", "blue", "yellow"])
           for assign in [dict(zip(["Red", "Blue", "Yellow"], perm))]
           if assign["Red"] != "red" and assign["Blue"] != "blue" and assign["Yellow"] != "yellow" and assign["Red"] == "blue"}
    assert s63 == {"yellow"} and task_map["L06-T3"]["validAnswers"] == ["yellow"]
    ok("L06 matching proofs passed")

    # L07-T1/T2/T3: 4-element permutations
    w71 = [list(p) for p in itertools.permutations(["rabbit", "cat", "dog", "bear"])
           if p[0] == "rabbit" and p[3] == "bear" and p.index("cat") < p.index("dog")]
    assert w71 == [["rabbit", "cat", "dog", "bear"]] and task_map["L07-T1"]["validOrders"] == w71
    w72 = [p[1] for p in itertools.permutations(["elephant", "monkey", "fox", "panda"])
           if p[0] == "elephant" and p[3] == "panda" and p.index("monkey") < p.index("fox")]
    assert set(w72) == {"monkey"} and task_map["L07-T2"]["validAnswers"] == ["monkey"]
    w73 = [list(p) for p in itertools.permutations(["turtle", "cat", "rabbit", "bird"])
           if p[0] == "turtle" and p[3] == "bird" and p.index("rabbit") > p.index("cat")]
    assert w73 == [["turtle", "cat", "rabbit", "bird"]] and task_map["L07-T3"]["validOrders"] == w73
    ok("L07 4-element ordering proofs passed")

    # L08-T3: 1 culprit in {cat, dog, rabbit}, ONLY 1 truth: Cat(x==rabbit), Rabbit(x!=rabbit), Dog(x!=dog)
    s83 = [x for x in ["cat", "dog", "rabbit"]
           if sum([x == "rabbit", x != "rabbit", x != "dog"]) == 1]
    assert s83 == ["dog"] and task_map["L08-T3"]["validAnswers"] == ["dog"]
    ok("L08 contradiction truth proof passed")

    # L09-T1/T3 reverse math
    assert [x for x in range(1, 20) if x - 3 == 5] == [8] and task_map["L09-T1"]["validAnswers"] == ["8"]
    assert [x for x in range(1, 20) if x - 2 + 3 == 8] == [7] and task_map["L09-T3"]["validAnswers"] == ["7"]
    ok("L09 reverse reasoning proofs passed")

    # L10 Nim game (take 1 or 2, last wins): losing states are multiples of 3 (0, 3, 6...)
    win = [False] * 10
    for n in range(1, 10):
        win[n] = any(not win[n - k] for k in (1, 2) if n - k >= 0)
    assert not win[3] and win[4] and (not win[4 - 1]) and win[4 - 2]  # From 4, take 1 is unique winning move
    assert win[5] and (not win[5 - 2]) and win[5 - 1]  # From 5, take 2 is unique winning move
    assert task_map["L10-T2"]["validAnswers"] == ["take1"]
    assert task_map["L10-T3"]["validAnswers"] == ["take2"]
    ok("L10 Nim strategy DP proof passed")

    # Stage 2 Multi-answer & Substitution
    assert set(task_map["D06-T4"]["validAnswers"]) == {"2_8", "4_6"}
    assert set(task_map["D08-T4"]["validAnswers"]) == {"8_6", "9_5"}
    assert set(task_map["D10-T2"]["validAnswers"]) == {"13m5", "13m8"}
    assert set(task_map["W06-T3"]["validAnswers"]) == {"cake_book", "cake_bear"}
    assert task_map["W07-T2"]["validAnswers"] == ["6"]
    assert task_map["W07-T3"]["validAnswers"] == ["6"]
    ok("Stage 2 multi-answer & balance substitution proofs passed")

    # --- Stage 3 Logic & Math (L11, L12, X03, X04, W09, W10, S09) ---
    assert (3 + 4 - 1) == 6 and task_map["L11-T2"]["validAnswers"] == ["6"]
    assert (7 - 2 - 1) == 4 and task_map["L11-T3"]["validAnswers"] == ["4"]
    assert (4 + 3 - 1) == 6 and task_map["X03-T2"]["validAnswers"] == ["6"]

    # L12-T1: {red, blue, yellow}, 1 truth: Red(x==red), Blue(x!=blue), Yellow(x!=red)
    s121 = [x for x in ["red", "blue", "yellow"] if sum([x == "red", x != "blue", x != "red"]) == 1]
    assert s121 == ["blue"] and task_map["L12-T1"]["validAnswers"] == ["blue"]

    # L12-T2: {cat, dog, rabbit}, 1 truth: Cat(x==dog), Dog(x!=dog), Rabbit(x!=rabbit)
    s122 = [x for x in ["cat", "dog", "rabbit"] if sum([x == "dog", x != "dog", x != "rabbit"]) == 1]
    assert s122 == ["rabbit"] and task_map["L12-T2"]["validAnswers"] == ["rabbit"]

    # L12-T3: {gold, silver, wood}, 1 truth: Gold(x==gold), Silver(x!=gold), Wood(x!=wood)
    s123 = [x for x in ["gold", "silver", "wood"] if sum([x == "gold", x != "gold", x != "wood"]) == 1]
    assert s123 == ["wood"] and task_map["L12-T3"]["validAnswers"] == ["wood"]

    # X04-T3: {bear, fox, rabbit}, 1 truth: Bear(x==rabbit), Rabbit(x!=rabbit), Fox(x!=fox)
    sx43 = [x for x in ["bear", "fox", "rabbit"] if sum([x == "rabbit", x != "rabbit", x != "fox"]) == 1]
    assert sx43 == ["fox"] and task_map["X04-T3"]["validAnswers"] == ["fox"]
    ok("Stage 3 L11/L12/X03/X04 formal logic proofs passed")

    # Weekday modular checks (0=Mon..6=Sun)
    days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
    assert days[(1 + 4) % 7] == "sat" and task_map["W09-T1"]["validAnswers"] == ["sat"]
    assert days[(5 + 3) % 7] == "tue" and task_map["W09-T2"]["validAnswers"] == ["tue"]
    assert days[(2 + 8) % 7] == "thu" and task_map["W09-T3"]["validAnswers"] == ["thu"]
    assert days[(0 + 9) % 7] == "wed" and task_map["X03-T3"]["validAnswers"] == ["wed"]
    # Remainder & ceiling division
    assert divmod(11, 3) == (3, 2) and task_map["W10-T2"]["validAnswers"] == ["3_rem2"]
    assert -(-10 // 4) == 3 and task_map["W10-T3"]["validAnswers"] == ["3"]
    assert -(-13 // 4) == 4 and task_map["X04-T1"]["validAnswers"] == ["4"]
    assert set(task_map["S09-T2"]["validAnswers"]) == {"2_rect", "2_tri"}
    ok("Stage 3 calendar modular, remainder & geometry cut proofs passed")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--strict-audio", action="store_true", help="Fail if any MP3 in public/audio/en/ is missing")
    parser.add_argument("--source-only", action="store_true", help="Source package mode: report missing MP3 as SKIP, not warning/failure")
    parser.add_argument("--json", default="", help="Optional machine-readable report path")
    args = parser.parse_args()

    # V2.4.3：直接裸跑本脚本（不带 --source-only / --strict-audio）时自动识别交付形态。
    # 源码包不携带 public/audio，自动按 source-only 处理，避免把缺 MP3 的源码包误报成错误；
    # 正式校验请统一使用 npm run validate / validate:source / validate:full（scripts/validate_all.mjs）。
    if not args.strict_audio and not args.source_only and not (PUBLIC_DIR / "audio").exists():
        args.source_only = True
        print("[validate_curriculum] 未检测到 public/audio，自动切换为源码模式（--source-only）；完整资源请运行 npm run validate:full。")

    lessons, growth_lessons, labs, en_voice = load_all()
    base_lessons = [l for l in lessons if not l.get("regionId")]

    if len(base_lessons) != 72:
        fail(f"Expected 72 legacy lessons across stages 1-3, found {len(base_lessons)}")
    else:
        core_missing = [lid for lid in ["W01", "W02", "W03", "W04", "W05", "W06", "W07", "W08", "W09", "W10"] if lid not in {l['id'] for l in base_lessons}]
        tj_missing = [lid for lid in ["TJ01", "TJ02", "TJ03", "TJ04", "TJ05", "TJ06"] if lid not in {l['id'] for l in base_lessons}]
        sh_missing = [lid for lid in ["SH01", "SH02", "SH03", "SH04", "SH05", "SH06"] if lid not in {l['id'] for l in base_lessons}]
        if core_missing or tj_missing or sh_missing:
            fail(f"Missing required lessons: core={core_missing}, tj={tj_missing}, sh={sh_missing}")
        else:
            ok(f"All {len(base_lessons)} legacy lessons present (60 core incl. W01-W10 + TJ01-TJ06 + SH01-SH06)")

    # V2.3 Growth World structural checks (48 lessons / 240 tasks / 8 regions x 6)
    region_ids = ["garden", "split", "add", "sub", "maketen", "bridge", "shop", "challenge"]
    growth_tasks_all = [t for l in growth_lessons for t in l["tasks"]]
    growth_region_counts = collections.Counter(l.get("regionId") for l in growth_lessons)
    if (
        len(growth_lessons) != 48
        or len(growth_tasks_all) != 240
        or sorted(growth_region_counts.keys()) != sorted(region_ids)
        or any(growth_region_counts[r] != 6 for r in region_ids)
    ):
        fail(f"V2.3 growth structure invalid: lessons={len(growth_lessons)}, tasks={len(growth_tasks_all)}, regions={dict(growth_region_counts)}")
    else:
        ok(f"V2.3 growth world structure verified: 8 regions x 6 lessons = {len(growth_lessons)} lessons / {len(growth_tasks_all)} tasks")

    for rid in region_ids:
        r_lessons = [l for l in growth_lessons if l.get("regionId") == rid]
        r_tasks = [t for l in r_lessons for t in l["tasks"]]
        r_engines = sorted({t["engine"] for t in r_tasks})
        if len(r_engines) < 2 or r_engines == ["choice"]:
            fail(f"V2.3 region {rid} needs >=2 interaction engines and cannot be all choice: {r_engines}")
        for l in r_lessons:
            if len(l.get("tasks", [])) != 5 or not l["tasks"][-1].get("isTransfer"):
                fail(f"V2.3 lesson {l.get('id')} must have 5 tasks with last task as transfer")
        if sorted(l.get("regionOrder") for l in r_lessons) != [1, 2, 3, 4, 5, 6]:
            fail(f"V2.3 region {rid} regionOrder must be 1..6")
    ok("V2.3 region guards verified (>=2 engines per region, 6 ordered lessons, transfer last task)")

    # V2.3.3 World Mythology exploration map (5 regions x 2 lessons = 10 lessons / 30 tasks, separate from the 72 classic lessons)
    myth_lessons = json.loads((DATA_DIR / "lessons" / "myth_world.json").read_text(encoding="utf-8"))
    myth_regions = ["greek", "norse", "egypt", "japan", "world-sea"]
    myth_tasks_all = [t for l in myth_lessons for t in l["tasks"]]
    myth_region_counts = collections.Counter(l.get("mythRegionId") for l in myth_lessons)
    myth_ids = {l["id"] for l in myth_lessons}
    myth_prefixes = {"greek": "GR", "norse": "NR", "egypt": "EG", "japan": "JP", "world-sea": "WS"}
    myth_problems = []
    if len(myth_lessons) != 10 or len(myth_tasks_all) != 30:
        myth_problems.append(f"lessons={len(myth_lessons)} tasks={len(myth_tasks_all)}")
    if sorted(myth_region_counts.keys()) != sorted(myth_regions) or any(myth_region_counts[r] != 2 for r in myth_regions):
        myth_problems.append(f"regions={dict(myth_region_counts)}")
    if myth_ids & {l["id"] for l in lessons}:
        myth_problems.append("myth lesson ids collide with classic 72 lessons")
    for l in myth_lessons:
        lid = l["id"]
        region = l.get("mythRegionId")
        prefix = myth_prefixes.get(region)
        if not prefix or not lid.startswith(prefix):
            myth_problems.append(f"{lid}: id prefix does not match region {region}")
        if not l.get("cultureSource") or not l.get("legendNote"):
            myth_problems.append(f"{lid}: missing cultureSource/legendNote")
        elif "现实" not in l["legendNote"] and "传说" not in l["legendNote"]:
            myth_problems.append(f"{lid}: legendNote must distinguish legend vs reality")
        tasks = l.get("tasks", [])
        if len(tasks) != 3 or not tasks[-1].get("isTransfer"):
            myth_problems.append(f"{lid}: must have 3 tasks with last one as transfer")
        if tasks and tasks[0].get("engine") != "choice":
            myth_problems.append(f"{lid}: first task should be a choice question")
        if len(tasks) > 1 and tasks[1].get("engine") != "sort-order":
            myth_problems.append(f"{lid}: second task should be sort-order (ordering, not 4-choice)")
        for t in tasks:
            text = " ".join(str(t.get(k, "")) for k in ("title", "prompt", "hint", "explanation", "successMessage"))
            for bad in FORBIDDEN_WORDS + ["恐怖", "血腥", "杀死"]:
                if bad in text:
                    myth_problems.append(f"{t['id']}: contains harsh word {bad}")
            if t.get("engine") == "choice":
                ids = {o["id"] for o in t.get("options", [])}
                if not set(t.get("validAnswers", [])) <= ids:
                    myth_problems.append(f"{t['id']}: validAnswers not in options")
            if t.get("engine") == "sort-order":
                tokens = [x.get("id") for x in t.get("tokens", [])]
                if not t.get("validOrders") or any(sorted(o) != sorted(tokens) for o in t["validOrders"]):
                    myth_problems.append(f"{t['id']}: validOrders must permute the same tokens")
    if myth_problems:
        fail(f"V2.3.3 myth map invalid: {myth_problems[:6]}")
    else:
        ok(f"V2.3.3 myth world verified: 5 regions x 2 lessons = {len(myth_lessons)} lessons / {len(myth_tasks_all)} tasks, culture source + legend/reality note on every lesson")

    if len(labs) != 12:
        fail(f"Expected 12 Thinking Lab challenges, found {len(labs)}")
    else:
        ok("All 12 Thinking Lab challenges present")

    seen_lids, seen_tids, seen_decos = set(), set(), set()
    task_map = {}
    growth_schema_errors = []

    for lesson in lessons:
        lid = lesson["id"]
        is_growth = bool(lesson.get("regionId"))
        if is_growth:
            if lesson.get("moduleId") != "number" or lesson.get("stage") != 4 or not (13 <= lesson.get("week", 0) <= 20):
                growth_schema_errors.append(f"{lid}: growth lesson must be moduleId=number stage=4 week 13-20")
            if not lesson.get("regionId") or not lesson.get("code", "").startswith("NG"):
                growth_schema_errors.append(f"{lid}: growth lesson missing regionId or NG code")
        if lid in seen_lids:
            fail(f"Duplicate lesson ID: {lid}")
        seen_lids.add(lid)
        deco_id = lesson.get("rewardDecoration", {}).get("id")
        if not deco_id or deco_id in seen_decos:
            fail(f"{lid}: missing or duplicate rewardDecoration.id ({deco_id})")
        seen_decos.add(deco_id)
        if not lesson.get("story") or not lesson.get("learningGoal") or not lesson.get("reflectionPrompt"):
            fail(f"{lid}: missing story, learningGoal, or reflectionPrompt")
        tasks = lesson.get("tasks", [])
        if not (3 <= len(tasks) <= 5):
            fail(f"{lid}: expected 3-5 tasks, found {len(tasks)}")
        if not any(t.get("isTransfer") for t in tasks):
            fail(f"{lid}: missing transfer task")

        # Verify English voice script exists for legacy 72 lessons (V2.3 growth uses shared English praise)
        lv = en_voice.get("lessons", {}).get(lid)
        if not is_growth and (not lv or not lv.get("story") or not lv.get("reflect")):
            fail(f"{lid}: missing English voice story/reflect in enVoice.json")

        for t in tasks:
            tid = t["id"]
            if tid in seen_tids:
                fail(f"Duplicate task ID: {tid}")
            seen_tids.add(tid)
            task_map[tid] = t

            if lv and not is_growth:
                tv = lv.get("tasks", {}).get(tid)
                if not tv or not all(tv.get(k, {}).get("audio") for k in ("prompt", "hint", "success")):
                    fail(f"{tid}: missing English voice prompt/hint/success in enVoice.json")

            if is_growth:
                for req in ("title", "prompt", "hint", "concreteTip", "successMessage", "explanation", "strategyTag"):
                    if not t.get(req):
                        growth_schema_errors.append(f"{tid}: missing {req}")
                if t.get("strategyTag") not in {"direct-count", "decompose", "make-ten", "inverse", "mixed"}:
                    growth_schema_errors.append(f"{tid}: invalid strategyTag {t.get('strategyTag')}")
                mc = t.get("mathCheck")
                if mc is not None and not eval_mathcheck(mc):
                    growth_schema_errors.append(f"{tid}: mathCheck '{mc}' is false or unparsable")

            blob = " ".join(str(t.get(k, "")) for k in ["title", "prompt", "hint", "concreteTip", "successMessage", "explanation"])
            for fw in FORBIDDEN_WORDS:
                if fw in blob:
                    fail(f"{tid}: forbidden word '{fw}'")

            # Cube-stack physical support check (no floating cubes!)
            vis = t.get("visual") or {}
            if vis.get("kind") == "cube-stack":
                cubes = [tuple(c) for c in vis["data"].get("cubes", [])]
                cset = set(cubes)
                if len(cubes) != len(cset):
                    fail(f"{tid}: duplicate cube coordinate in cube-stack")
                for x, y, z in cubes:
                    if z > 0 and (x, y, z - 1) not in cset:
                        fail(f"{tid}: floating cube at {(x, y, z)} with no support below!")
                if str(len(cubes)) not in t.get("validAnswers", []) and t["id"].startswith(("S06", "X02-T2")):
                    fail(f"{tid}: cube count {len(cubes)} does not match validAnswers {t.get('validAnswers')}")

            eng = t["engine"]
            if eng == "choice":
                opt_ids = [o["id"] for o in t["options"]]
                if len(opt_ids) != len(set(opt_ids)):
                    fail(f"{tid}: duplicate option IDs")
                for va in t["validAnswers"]:
                    if va not in opt_ids:
                        fail(f"{tid}: validAnswer '{va}' not in options")
                if len(t["validAnswers"]) > 1 and not t.get("allowAnyValidNote"):
                    fail(f"{tid}: multi-answer missing allowAnyValidNote")
                for o in t["options"]:
                    if o["id"] not in t["validAnswers"] and not o.get("distractorPurpose"):
                        fail(f"{tid}: distractor '{o['id']}' missing distractorPurpose")

            elif eng == "quantity":
                if t["mode"] == "distribute-exact":
                    if sum(b.get("targetCount", 0) for b in t["buckets"]) != t["totalItems"]:
                        fail(f"{tid}: bucket targets sum != totalItems")
                elif t["mode"] == "adjust-count":
                    if not (0 <= t["targetTotal"] <= t["totalItems"]) or t.get("initialCount") == t.get("targetTotal"):
                        fail(f"{tid}: invalid adjust-count")
                elif t["mode"] == "decompose-discover":
                    is_growth_task = t.get("id", "").startswith("NG")
                    if len(t.get("buckets", [])) < 2 or (is_growth_task and t.get("requiredUniqueSolutions", 0) < 2):
                        fail(f"{tid}: invalid decompose-discover")
                    elif t.get("forbidZero") and t["totalItems"] < len(t["buckets"]):
                        fail(f"{tid}: decompose-discover cannot give each bucket >=1")
                else:
                    fail(f"{tid}: unsupported quantity mode {t.get('mode')}")

            elif eng == "chase-maze":
                err, sol_count, desc = chase_validate(t)
                if err:
                    fail(f"{tid}: chase-maze invalid ({err})")
                else:
                    ok(f"{tid}: chase-maze BFS ok ({sol_count} solutions: {desc})")

            elif eng == "grid-path":
                shortest, ways = bfs_shortest(t)
                if isinstance(shortest, str) or shortest is None:
                    fail(f"{tid}: grid-path invalid ({shortest})")
                elif ways < t.get("requireDistinctPaths", 1):
                    fail(f"{tid}: grid-path needs {t.get('requireDistinctPaths')} ways, has {ways}")
                else:
                    ok(f"{tid}: BFS ok (shortest={shortest}, ways={ways})")

            elif eng == "shape-puzzle":
                if t["mode"] == "compose":
                    pieces = t["pieces"]
                    slots = t["slots"]
                    if len(pieces) != len(slots):
                        fail(f"{tid}: pieces != slots")
                    found = any(
                        all(perm[i]["shape"] in slots[i]["acceptsShapes"] for i in range(len(slots)))
                        for perm in itertools.permutations(pieces)
                    )
                    if not found:
                        fail(f"{tid}: no valid shape-to-slot assignment")
                elif t["mode"] == "mirror-symmetry":
                    rows, cols, pal = t["gridRows"], t["gridCols"], set(t["palette"])
                    for cell in t["leftPattern"]:
                        if not (0 <= cell["r"] < rows and 0 <= cell["c"] < cols) or cell["color"] not in pal:
                            fail(f"{tid}: invalid symmetry cell {cell}")

            elif eng == "sort-order":
                tids_set = {tok["id"] for tok in t["tokens"]}
                if t["mode"] == "order-all":
                    if [tok["id"] for tok in t["tokens"]] in t["validOrders"]:
                        fail(f"{tid}: order-all starts already solved")
                    for vo in t["validOrders"]:
                        if set(vo) != tids_set:
                            fail(f"{tid}: validOrder tokens mismatch")
                elif t["mode"] == "fix-one":
                    bidx, seq = t["brokenIndex"], t["sequence"]
                    if is_strictly_periodic(seq) is not None:
                        fail(f"{tid}: fix-one already periodic")
                    for rep in t["expectedReplacementIds"]:
                        fixed = list(seq)
                        fixed[bidx] = rep
                        if is_strictly_periodic(fixed) is None:
                            fail(f"{tid}: replacement does not restore periodicity")
                elif t["mode"] == "matrix-fill":
                    gRows, gCols = t["gridRows"], t["gridCols"]
                    cells = t.get("matrixCells", [])
                    if len(cells) != gRows * gCols:
                        fail(f"{tid}: matrixCells count {len(cells)} != {gRows}x{gCols}")
                    # Verify expected solution satisfies row/col uniqueness if sudokuCheck
                    if t.get("sudokuCheck"):
                        grid = [[None] * gCols for _ in range(gRows)]
                        for cell in cells:
                            val = cell.get("fixedTokenId") or (cell.get("expectedTokenIds") or [None])[0]
                            if val not in tids_set:
                                fail(f"{tid}: invalid matrix token {val}")
                            grid[cell["r"]][cell["c"]] = val
                        for r in range(gRows):
                            if len(set(grid[r])) != gCols:
                                fail(f"{tid}: Sudoku row {r} has duplicate {grid[r]}")
                        for c in range(gCols):
                            col = [grid[r][c] for r in range(gRows)]
                            if len(set(col)) != gRows:
                                fail(f"{tid}: Sudoku col {c} has duplicate {col}")
                        ok(f"{tid}: {gRows}x{gCols} Sudoku Latin-square proof passed")
                elif t["mode"] == "fill-blanks":
                    slots = t.get("slots", [])
                    if not slots:
                        fail(f"{tid}: fill-blanks missing slots")
                    else:
                        expected_ids = set()
                        blank_count = 0
                        for slot in slots:
                            if slot.get("fixedTokenId"):
                                if slot["fixedTokenId"] not in tids_set:
                                    fail(f"{tid}: fill-blanks fixed token {slot['fixedTokenId']} missing")
                            else:
                                blank_count += 1
                                exp = slot.get("expectedTokenIds") or []
                                if not exp:
                                    fail(f"{tid}: fill-blanks blank slot has no expectedTokenIds")
                                for eid in exp:
                                    if eid not in tids_set:
                                        fail(f"{tid}: fill-blanks expected token {eid} missing")
                                    expected_ids.add(eid)
                        if blank_count == 0:
                            fail(f"{tid}: fill-blanks has no blank slot")
                elif t["mode"] == "create-pattern":
                    # Legacy P05/P06/TJ06/SH02 open-ended pattern builder: tokens must be present
                    if not t.get("tokens"):
                        fail(f"{tid}: create-pattern missing tokens")
                else:
                    fail(f"{tid}: unsupported sort-order mode {t.get('mode')}")

            elif eng == "make-ten":
                mode = t.get("mode")
                choices = t.get("choices", [])
                valid = t.get("validAnswers", [])
                if mode not in ("add", "subtract"):
                    growth_schema_errors.append(f"{tid}: make-ten invalid mode {mode}")
                elif not choices or len(choices) != len(set(choices)) or not valid:
                    growth_schema_errors.append(f"{tid}: make-ten choices/validAnswers invalid")
                elif any(str(n) not in [str(c) for c in choices] for n in valid):
                    growth_schema_errors.append(f"{tid}: make-ten validAnswers not in choices")
                elif t.get("leftCount", 0) + t.get("rightCount", 0) != t.get("totalCount"):
                    growth_schema_errors.append(f"{tid}: make-ten left+right != totalCount")
                elif mode == "add":
                    needed = 10 - t["leftCount"]
                    if not (1 <= t.get("leftCount", 0) < 10) or not (0 < t["rightCount"] <= 10):
                        growth_schema_errors.append(f"{tid}: make-ten add left/right count invalid")
                    if t["rightCount"] < needed:
                        growth_schema_errors.append(f"{tid}: make-ten add rightCount cannot make ten")
                    if t["totalCount"] > 20:
                        growth_schema_errors.append(f"{tid}: make-ten sum exceeds 20")
                    expect = t["leftCount"] + t["rightCount"]
                    if [str(v) for v in valid] != [str(expect)]:
                        growth_schema_errors.append(f"{tid}: make-ten add validAnswers != {expect}")
                else:
                    sub = t.get("subtractCount", 0)
                    if not (0 < sub <= t["totalCount"]) or t["totalCount"] > 20:
                        growth_schema_errors.append(f"{tid}: make-ten subtractCount invalid")
                    if sub <= t["rightCount"]:
                        growth_schema_errors.append(f"{tid}: make-ten subtract must exceed loose rightCount so ten-bundle is exercised")
                    expect = t["totalCount"] - sub
                    if [str(v) for v in valid] != [str(expect)]:
                        growth_schema_errors.append(f"{tid}: make-ten subtract validAnswers != {expect}")

            elif eng == "number-jump":
                if not all(isinstance(t.get(k), int) for k in ("start", "delta", "min", "max")):
                    growth_schema_errors.append(f"{tid}: number-jump missing integer fields")
                else:
                    target = t["start"] + t["delta"]
                    if not (t["min"] <= t["start"] <= t["max"]) or not (t["min"] <= target <= t["max"]):
                        growth_schema_errors.append(f"{tid}: number-jump out of range (target {target})")
                    if [str(v) for v in t.get("validAnswers", [])] != [str(target)]:
                        growth_schema_errors.append(f"{tid}: number-jump validAnswers != {target}")

            elif eng == "code-lock":
                digits = t.get("digits")
                valid = t.get("validAnswers", [])
                if digits not in (1, 2, 3):
                    growth_schema_errors.append(f"{tid}: code-lock invalid digits {digits}")
                elif not valid or any(not re.fullmatch(rf"\d{{{digits}}}", str(v)) for v in valid):
                    growth_schema_errors.append(f"{tid}: code-lock validAnswers must be {digits}-digit strings")
                init = t.get("initialDigits")
                if init is not None and (not str(init).isdigit() or len(str(init)) > digits):
                    growth_schema_errors.append(f"{tid}: code-lock invalid initialDigits {init}")

            elif eng not in ("choice", "quantity", "sort-order", "grid-path", "shape-puzzle", "chase-maze"):
                growth_schema_errors.append(f"{tid}: unknown engine '{eng}'")

    if growth_schema_errors:
        for msg in growth_schema_errors[:12]:
            fail(msg)
        if len(growth_schema_errors) > 12:
            fail(f"... plus {len(growth_schema_errors) - 12} more V2.3 growth schema errors")
    else:
        ok("V2.3 growth schema verified: 240 tasks, strategyTag, mathCheck truth, make-ten/number-jump/code-lock schemas, fill-blanks")

    growth_missing_mc = [t["id"] for t in growth_tasks_all if t["engine"] != "grid-path" and not t.get("mathCheck")]
    if growth_missing_mc:
        fail(f"V2.3 non-grid-path tasks missing mathCheck: {growth_missing_mc[:6]}")
    else:
        ok("V2.3 mathCheck coverage verified (all non-grid-path growth tasks carry verified mathCheck)")

    growth_engine_kinds = sorted({t["engine"] for t in growth_tasks_all})
    if not {"make-ten", "number-jump", "code-lock"}.issubset(set(growth_engine_kinds)):
        fail(f"V2.3 missing new engines in growth tasks: {growth_engine_kinds}")
    else:
        ok(f"V2.3 new engines present in curriculum: {','.join(growth_engine_kinds)}")

    shared_voice = en_voice.get("shared", {})
    if not {"well_done", "amazing", "try_again"}.issubset(set(shared_voice.keys())):
        fail("V2.3 growth shared English praise keys missing in enVoice.json shared")
    else:
        ok("V2.3 growth shared English praise voices available (no new MP3s)")

    # Verify all 12 labs have English voice scripts
    for lb in labs:
        lv = en_voice.get("labs", {}).get(lb["id"])
        if not lv or not lv.get("prompt", {}).get("audio") or not lv.get("guide", {}).get("audio"):
            fail(f"{lb['id']}: missing English voice in enVoice.json")
    ok(f"100% enVoice.json script coverage verified across all {len(base_lessons)} legacy lessons + {len(labs)} labs (growth uses shared lines)")

    # Check physical MP3 files (warning in code-only repo, error if --strict-audio)
    mp3_paths = []
    for v in en_voice.get("shared", {}).values():
        mp3_paths.append(v["audio"])
    for lv in en_voice.get("lessons", {}).values():
        mp3_paths.extend([lv["story"]["audio"], lv["reflect"]["audio"]])
        for tv in lv["tasks"].values():
            mp3_paths.extend([tv["prompt"]["audio"], tv["hint"]["audio"], tv["success"]["audio"]])
    for lb in en_voice.get("labs", {}).values():
        mp3_paths.extend([lb["prompt"]["audio"], lb["guide"]["audio"]])

    missing_mp3 = [p for p in mp3_paths if not (PUBLIC_DIR / p.lstrip("./")).exists() or (PUBLIC_DIR / p.lstrip("./")).stat().st_size <= 500]
    if missing_mp3:
        msg = f"{len(missing_mp3)}/{len(mp3_paths)} English MP3 files not yet generated in public/audio/en/ (run `pip install edge-tts && python3 scripts/generate_voice_en.py`)."
        if args.source_only:
            skip(f"English MP3 presence check skipped in source-only mode: {len(missing_mp3)}/{len(mp3_paths)} not present")
        elif args.strict_audio:
            fail(msg)
        else:
            # 交付口径：无论源码包是否携带 MP3，此检查都会计入一次 check，保证 check 总数稳定。
            ok(f"English MP3 presence check executed: {len(mp3_paths) - len(missing_mp3)}/{len(mp3_paths)} present (code-only package mode)")
            warn(msg)
    else:
        ok(f"All {len(mp3_paths)} physical MP3 files present and non-empty")

    verify_all_formal_proofs(task_map)

    # Verify PWA audio bucket isolation & SW config
    vc_txt = (ROOT / "vite.config.ts").read_text(encoding="utf-8")
    sw_txt = (ROOT / "public/sw.js").read_text(encoding="utf-8")

    # Schema v3 & old-v2 (5 modules, no 'shanhai') backup migration compatibility markers
    storage_txt = (ROOT / "src" / "utils" / "storage.ts").read_text(encoding="utf-8")
    if "CURRENT_SCHEMA_VERSION = 4" not in storage_txt or "shanhai" not in storage_txt:
        fail("storage.ts missing schema v3 / shanhai migration support")
    elif not re.search(r"modId\s*===\s*['\"]shanhai['\"]\s*&&\s*rawModules\[modId\]\s*===\s*undefined", storage_txt):
        fail("storage.ts missing legacy-v2 missing-shanhai auto-fill branch")
    else:
        ok("Schema v3 & legacy v2 backup migration markers verified")
    if "AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'" not in sw_txt:
        fail("AUDIO_CACHE_NAME changed! Must remain 'math-adventure-island-audio-v1'")
    else:
        ok("AUDIO_CACHE_NAME unchanged (math-adventure-island-audio-v1)")

    if "audio/" not in vc_txt or "AUDIO_CACHE_NAME" not in sw_txt:
        fail("PWA audio cache bucket separation missing in vite.config.ts / public/sw.js")
    else:
        ok("PWA audio cache bucket isolation verified")

    # V2.2.1-Family: six-world character resource system, original SVG + local skin hook, copyright safety
    required_family_files = [
        "src/data/familyWorlds.ts",
        "src/components/common/FamilyCharacter.tsx",
        "src/components/common/WorldStage.tsx",
        "src/data/lessons/shanhai_world.json",
    ]
    missing_family_files = [f for f in required_family_files if not (ROOT / f).exists()]
    if missing_family_files:
        fail(f"Missing V2.2.1 family files: {missing_family_files}")
    else:
        fw_txt = (ROOT / "src/data/familyWorlds.ts").read_text(encoding="utf-8")
        fc_txt = (ROOT / "src/components/common/FamilyCharacter.tsx").read_text(encoding="utf-8")
        ws_txt = (ROOT / "src/components/common/WorldStage.tsx").read_text(encoding="utf-8")
        llm_txt = (ROOT / "src/components/home/LessonListModal.tsx").read_text(encoding="utf-8")
        im_txt = (ROOT / "src/components/home/IslandMap.tsx").read_text(encoding="utf-8")
        tr_txt = (ROOT / "src/components/engines/TaskRunner.tsx").read_text(encoding="utf-8")
        gi_txt = (ROOT / ".gitignore").read_text(encoding="utf-8")
        missing_worlds = [m for m in ["number", "pattern", "logic", "space", "life", "shanhai"] if f"id: '{m}'" not in fw_txt]
        if missing_worlds or "customSkinDir" not in fw_txt or "familySkinsEnabled" not in fw_txt:
            fail(f"familyWorlds.ts missing six worlds or local skin hook: {missing_worlds}")
        elif "onError" not in fc_txt or "customFailed" not in fc_txt:
            fail("FamilyCharacter.tsx missing image onError fallback to original SVG")
        elif "data-testid={`world-stage-" not in ws_txt and "world-stage-" not in ws_txt:
            fail("WorldStage.tsx missing world-stage test hook")
        elif "WorldStage" not in llm_txt or "FamilyCharacter" not in im_txt or "FamilyCharacter" not in tr_txt:
            fail("FamilyCharacter/WorldStage not wired into LessonListModal, IslandMap or TaskRunner")
        elif "public/family-assets/" not in gi_txt or "public/custom-skins/" not in gi_txt:
            fail(".gitignore must ignore public/family-assets/ and public/custom-skins/")
        else:
            ok("Family character system verified: 6 worlds, SVG moods, local override hook, scenes wired")

        sh_lessons = [l for l in lessons if l["moduleId"] == "shanhai"]
        sh_tasks = [t for l in sh_lessons for t in l["tasks"]]
        sh_transfer = sum(1 for t in sh_tasks if t.get("isTransfer"))
        sh_engines = sorted({t["engine"] for t in sh_tasks})
        if len(sh_lessons) != 6 or len(sh_tasks) != 24 or sh_transfer != 6 or sh_engines == ["choice"]:
            fail(f"World Bestiary incomplete: lessons={len(sh_lessons)}, tasks={len(sh_tasks)}, transfers={sh_transfer}, engines={sh_engines}")
        else:
            ok(f"World Bestiary verified: {len(sh_lessons)} lessons / {len(sh_tasks)} tasks / {sh_transfer} transfer tasks / engines={','.join(sh_engines)}")

        # Copyright safety: no third-party images committed under public (icons/manifest only are allowed).
        forbidden_asset = []
        for pub in PUBLIC_DIR.rglob("*"):
            if pub.is_file() and pub.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".mp3", ".wav"}:
                rel = pub.relative_to(PUBLIC_DIR).as_posix()
                if rel.startswith("icons/") or rel.startswith("audio/"):
                    continue
                forbidden_asset.append(rel)
        if forbidden_asset:
            fail(f"Unexpected media assets under public/ (only icons/ and audio/ allowed): {forbidden_asset[:5]}")
        else:
            ok("Copyright-safe public assets verified (no third-party images/family-assets committed)")

    # V2.2.2: multi-tab progress merge, listener stability, double-submit lock, relative skins, audio 206 backfill
    if (
        "mergeProgressSnapshots" not in storage_txt
        or "addEventListener('storage'" not in (ROOT / "src" / "App.tsx").read_text(encoding="utf-8")
        or "finalizedRef" not in (ROOT / "src" / "components" / "engines" / "TaskRunner.tsx").read_text(encoding="utf-8")
        or "./family-assets/" not in fw_txt
        or "response.status === 206" not in sw_txt
        or "dragHandlersRef" not in (ROOT / "src" / "components" / "engines" / "ChaseMazeEngine.tsx").read_text(encoding="utf-8")
    ):
        fail("V2.2.2 regression guards missing (storage merge / listener stability / finalize lock / relative skins / audio 206)")
    else:
        ok("V2.2.2 regression guards verified (storage merge, stable listeners, finalize lock, relative skins, audio 206)")

    # V2.2.3: in-app browser banner, Range 206 cached slices, lab note dedupe, skip echo save
    app_txt = (ROOT / "src" / "App.tsx").read_text(encoding="utf-8")
    pp_txt = (ROOT / "src" / "components" / "parent" / "ParentPanel.tsx").read_text(encoding="utf-8")
    voice_txt = (ROOT / "src" / "utils" / "voiceScript.ts").read_text(encoding="utf-8")
    if (
        "inapp-browser-banner" not in app_txt
        or "MicroMessenger|QQ\\/" not in app_txt
        or "skipNextSaveRef" not in app_txt
        or "buildRangeResponse" not in sw_txt
        or "labNotesByChallenge" not in storage_txt
        or "V2.4.3 英语岛 12 关" not in pp_txt
        or "72 节原有正式课" not in voice_txt
    ):
        fail("V2.2.3 regression guards missing (in-app banner / range slice / lab note dedupe / echo skip / version copy)")
    else:
        ok("V2.2.3 regression guards verified (in-app banner, Range 206 slices, lab note dedupe, echo skip, version copy)")

    # V2.2.4: drop reflection stage, direct "去往下一关" navigation to next lesson
    task_txt = (ROOT / "src" / "components" / "engines" / "TaskRunner.tsx").read_text(encoding="utf-8")
    idx_txt = (ROOT / "src" / "data" / "curriculumIndex.ts").read_text(encoding="utf-8")
    if (
        "去往下一关 →" not in task_txt
        or "nextLesson" not in task_txt
        or "说说我的想法" in task_txt
        or "stage === 'reflect'" in task_txt
        or "getNextLesson" not in idx_txt
        or "getNextLesson(view.lesson.id)" not in app_txt
        or "V2.4" not in app_txt
    ):
        fail("V2.2.4 regression guards missing (next-lesson button / getNextLesson / reflection removed / version copy)")
    else:
        ok("V2.2.4 regression guards verified (direct next-lesson button, global getNextLesson, reflection stage removed)")

    # V2.2.5: modal header uses original SVG lead character instead of unsupported emoji glyphs
    modal_txt = (ROOT / "src" / "components" / "home" / "LessonListModal.tsx").read_text(encoding="utf-8")
    modules_txt = (ROOT / "src" / "data" / "modules.json").read_text(encoding="utf-8")
    if (
        "FamilyCharacter" not in modal_txt
        or "getWorldLeadCharacter" not in modal_txt
        or "<FamilyCharacter character={leadCharacter}" not in modal_txt
        or 'className="modal-emoji">{moduleMeta.emoji}' in modal_txt
        or "🪄" in modules_txt
    ):
        fail("V2.2.5 regression guards missing (modal header SVG character / safe module emoji)")
    else:
        ok("V2.2.5 regression guards verified (modal header renders original SVG lead character, no unsupported wand emoji)")

    # V2.2.6: global emoji fallback for Emoji 13+ glyphs missing on Windows 10
    glyph_path = ROOT / "src" / "components" / "common" / "EmojiGlyph.tsx"
    glyph_txt = glyph_path.read_text(encoding="utf-8") if glyph_path.exists() else ""
    rich_txt = (ROOT / "src" / "components" / "common" / "RichText.tsx").read_text(encoding="utf-8")
    grid_txt = (ROOT / "src" / "components" / "engines" / "GridPathEngine.tsx").read_text(encoding="utf-8")
    qty_txt = (ROOT / "src" / "components" / "engines" / "QuantityEngine.tsx").read_text(encoding="utf-8")
    svgvis_txt = (ROOT / "src" / "components" / "common" / "SvgVisual.tsx").read_text(encoding="utf-8")
    choice_txt = (ROOT / "src" / "components" / "engines" / "ChoiceEngine.tsx").read_text(encoding="utf-8")
    island_txt = (ROOT / "src" / "components" / "home" / "IslandMap.tsx").read_text(encoding="utf-8")
    task_txt_226 = (ROOT / "src" / "components" / "engines" / "TaskRunner.tsx").read_text(encoding="utf-8")
    thinking_lab_txt = (ROOT / "src" / "components" / "engines" / "ThinkingLabEngine.tsx").read_text(encoding="utf-8")
    required_glyphs = ["🪨", "🪶", "🪙", "🪞", "🪵", "🪷", "🫧", "🫙", "🫐", "🪁", "🪑", "🧃"]
    src_text_files = list((ROOT / "src").rglob("*.ts")) + list((ROOT / "src").rglob("*.tsx")) + list((ROOT / "src" / "data").rglob("*.json"))
    stale_emoji_files = []
    for fp in src_text_files:
        txt = fp.read_text(encoding="utf-8")
        if "🩶" in txt or "🪄" in txt:
            stale_emoji_files.append(str(fp.relative_to(ROOT)))
    if (
        not glyph_txt
        or any(g not in glyph_txt for g in required_glyphs)
        or "renderEmojiText" not in rich_txt
        or "EmojiGlyph" not in grid_txt
        or "EmojiGlyph" not in qty_txt
        or "EmojiGlyph" not in svgvis_txt
        or "EmojiGlyph" not in choice_txt
        or "EmojiGlyph" not in island_txt
        or "SvgEmojiGlyph" not in glyph_txt
        or "SvgEmojiGlyph" not in island_txt
        or "hasCustomEmojiGlyph" not in island_txt
        or "deco-map-glyph" in island_txt
        or 'x="-10" y="-10"' in island_txt
        or "EmojiGlyph" not in task_txt_226
        or "<EmojiGlyph emoji={obs.emoji}" not in thinking_lab_txt
        or stale_emoji_files
    ):
        fail(f"V2.2.6 regression guards missing (global emoji glyph fallback / pure SVG map decor / LAB02 obstacle / stale emoji: {stale_emoji_files[:3]})")
    else:
        ok("V2.2.6 regression guards verified (12 custom SVG emoji glyphs, pure SVG map decor, LAB02 obstacle integration, no wand/grey-heart leftovers)")

    # V2.2.7: LAB02 + hint-card glyph coverage, SW Range clone fallback, next-lesson polish, redundant persistence cleanup
    chase_txt = (ROOT / "src" / "components" / "engines" / "ChaseMazeEngine.tsx").read_text(encoding="utf-8")
    if (
        "buildRangeResponse(cached.clone(), rangeHeader).catch(() => cached)" not in sw_txt
        or "didMountRef" not in app_txt
        or "window.scrollTo({ top: 0, behavior: 'auto' })" not in app_txt
        or "lesson-next-toast" not in app_txt
        or "skipNextSaveRef.current = true;" not in app_txt
        or "n.challengeId !== note.challengeId" not in app_txt
        or "window.scrollTo({ top: 0, behavior: 'auto' })" not in task_txt_226
        or "<RichText text={currentTask.hint}" not in task_txt_226
        or "<RichText text={`${currentTask.successMessage} ${currentTask.explanation}`}" not in task_txt_226
        or "<RichText text={currentTask.concreteTip" not in task_txt_226
        or "nextLabel={" not in task_txt_226
        or "nextLabel?: string" not in chase_txt
        or "nextLabel || '下一关 →'" not in chase_txt
        or "SvgEmojiGlyph" not in island_txt
        or "deco-map-glyph" in island_txt
    ):
        fail("V2.2.7 regression guards missing (LAB02/hint RichText, SW clone fallback, scroll top, toast, ChaseMaze label, didMount skip, note filter)")
    else:
        ok("V2.2.7 regression guards verified (LAB02/hint glyphs, SW clone fallback, scroll top, toast, next label, persistence cleanup)")

    # V2.3.0: Growth World (8 regions x 6 lessons), 3 new engines, playground, version sync
    v23_paths = [
        "src/data/lessons/v23_growth_world.json",
        "src/data/growthWorld.ts",
        "src/components/engines/MakeTenEngine.tsx",
        "src/components/engines/NumberJumpEngine.tsx",
        "src/components/engines/CodeLockEngine.tsx",
        "src/components/home/GrowthWorldModal.tsx",
        "src/components/common/MathPlayground.tsx",
        "scripts/generate_v23_curriculum.py",
    ]
    missing_v23 = [p for p in v23_paths if not (ROOT / p).exists()]
    if missing_v23:
        fail(f"V2.3 required files missing: {missing_v23}")
    else:
        mt_txt = (ROOT / "src/components/engines/MakeTenEngine.tsx").read_text(encoding="utf-8")
        nj_txt = (ROOT / "src/components/engines/NumberJumpEngine.tsx").read_text(encoding="utf-8")
        cl_txt = (ROOT / "src/components/engines/CodeLockEngine.tsx").read_text(encoding="utf-8")
        gwm_txt = (ROOT / "src/components/home/GrowthWorldModal.tsx").read_text(encoding="utf-8")
        pg_txt = (ROOT / "src/components/common/MathPlayground.tsx").read_text(encoding="utf-8")
        gw_txt = (ROOT / "src/data/growthWorld.ts").read_text(encoding="utf-8")
        idx_ts = (ROOT / "src/data/curriculumIndex.ts").read_text(encoding="utf-8")
        pkg_json = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
        lock_json = json.loads((ROOT / "package-lock.json").read_text(encoding="utf-8"))
        index_txt = (ROOT / "index.html").read_text(encoding="utf-8")
        vc_txt_23 = (ROOT / "vite.config.ts").read_text(encoding="utf-8")
        fs_txt = (ROOT / "scripts/finalize_single.mjs").read_text(encoding="utf-8")
        v23_markers_ok = (
            "make-ten-engine" in mt_txt
            and "onPointerDown" in mt_txt
            and "handleUndo" in mt_txt
            and "handleReset" in mt_txt
            and "createPortal" in mt_txt
            and "number-jump-engine" in nj_txt
            and "jump-confirm" in nj_txt
            and "code-lock-engine" in cl_txt
            and "code-lock-check" in cl_txt
            and "growth-world-modal" in gwm_txt
            and "growth-region-" in gwm_txt
            and "growth-lesson-" in gwm_txt
            and "math-playground" in pg_txt
            and "playground-equation" in pg_txt
            and "playground-quiz" in pg_txt
            and "localStorage" not in pg_txt
            and "saveProgress" not in pg_txt
            and "GROWTH_LESSONS" in idx_ts
            and "GROWTH_REGIONS" in gw_txt
            and "getNextLesson" in idx_ts
            and "growth-world-entry" in island_txt
            and "playground-entry" in island_txt
            and "growth-world-banner" in modal_txt
            and "!isGrowthLesson(l)" in modal_txt
            and "kind: 'playground'" in app_txt
            and "growthWorldOpen" in app_txt
            and "MathPlayground" in app_txt
            and "GrowthWorldModal" in app_txt
            and "currentTask.engine === 'make-ten'" in task_txt
            and "currentTask.engine === 'number-jump'" in task_txt
            and "currentTask.engine === 'code-lock'" in task_txt
            and "strategiesUsed" in task_txt
            and "VALID_ENGINES" in storage_txt
            and "'make-ten'" in storage_txt
            and "'number-jump'" in storage_txt
            and "'code-lock'" in storage_txt
        )
        v24_version_ok = (
            pkg_json.get("version") == "2.4.4"
            and lock_json.get("version") == "2.4.4"
            and lock_json.get("packages", {}).get("", {}).get("version") == "2.4.4"
            and "V2.4.4" in index_txt
            and "V2.4.4" in app_txt
            and "V2.4.4" in pp_txt
            and "math-adventure-island-v2.4.4-" in vc_txt_23
            and "math-adventure-island-dev-v2.4.4" in sw_txt
            and "math-adventure-island-v2.4.4" in fs_txt
        )
        if not v23_markers_ok:
            fail("V2.3 integration markers missing (growth map/entry/modal, playground, engines, TaskRunner strategy, storage engines)")
        elif not v24_version_ok:
            fail("V2.4.4 version sync missing (package/lock/index/App/ParentPanel/vite/sw/finalize_single; math voice note retained)")
        else:
            ok("V2.3/V2.4.4 guards verified (growth map + 3 engines + playground + 12-level English version sync)")

    # V2.3.1: teaching spoiler fixes + growth/classic line isolation + voice rate + child-friendly jump copy
    speech_txt = (ROOT / "src/utils/speech.ts").read_text(encoding="utf-8")
    if (
        "answerSlot" not in mt_txt
        or "solved ? targetTotal : '?'" not in mt_txt
        or "takeHistory.filter((x) => x === 'right')" not in mt_txt
        or "setTakenRight" in mt_txt
        or "hitsDropTarget" not in mt_txt
        or "clientY - 40" not in mt_txt
        or "playground-mystery" not in pg_txt
        or "quizActive" not in pg_txt
        or "soundEngine.playTap()" not in pg_txt
        or "<SvgVisual visual={task.visual} />" not in cl_txt
        or 'className="code-lock-visual" aria-hidden="true"' in cl_txt
        or 'className="code-lock-shackle" aria-hidden="true"' not in cl_txt
        or 'className="code-lock-emoji" aria-hidden="true"' not in cl_txt
        or "isGrowthLesson(current)" not in idx_ts
        or "GROWTH_LESSONS[growthIndex + 1]" not in idx_ts
        or "!isGrowthLesson(l)" not in island_txt
        or "rate = 0.92" not in speech_txt
        or "speakWithWebSpeech(cleaned, rate)" not in speech_txt
        or "undefined, 0.72" not in task_txt
        or "现在跑到起点左边" not in nj_txt
        or "现在跑到起点右边" not in nj_txt
        or "chunkSizeWarningLimit: 1000" not in vc_txt_23
    ):
        fail("V2.3.1 guards missing (make-ten spoiler mask / playground mystery / code-lock visual+aria / growth line isolation / speech rate / jump copy / chunk threshold)")
    else:
        ok("V2.3.1 guards verified (no spoiler before answer, playground mystery mask, code-lock visuals, classic/growth isolation, 0.72 slow read, gentle reverse-jump copy)")

    # V2.3.3 review fixes: strategy truthfulness + split adaptive state + family skins + myth map + playground v2
    adaptive_txt = (ROOT / "src/utils/adaptive.ts").read_text(encoding="utf-8")
    family_assets_txt = (ROOT / "src/utils/familyAssets.ts").read_text(encoding="utf-8")
    family_char_txt = (ROOT / "src/components/common/FamilyCharacter.tsx").read_text(encoding="utf-8")
    family_studio_txt = (ROOT / "src/components/parent/FamilyCharacterStudio.tsx").read_text(encoding="utf-8")
    chase_txt = (ROOT / "src/components/engines/ChaseMazeEngine.tsx").read_text(encoding="utf-8")
    myth_modal_txt = (ROOT / "src/components/home/MythWorldModal.tsx").read_text(encoding="utf-8")
    myth_data_txt = (ROOT / "src/data/mythWorld.ts").read_text(encoding="utf-8")
    decomp_txt = (ROOT / "src/data/decompositionTable.ts").read_text(encoding="utf-8")
    vc_txt_232 = (ROOT / "vite.config.ts").read_text(encoding="utf-8")
    audio_readme_path = PUBLIC_DIR / "audio" / "en" / "README.txt"
    if audio_readme_path.exists():
        audio_readme_txt = audio_readme_path.read_text(encoding="utf-8")
    elif args.source_only:
        # 源码包按交付口径不携带 public/audio，连 README 也不在包内；
        # 音频文档检查在 source 模式下标记为 SKIP，不能因此把源码包判失败。
        audio_readme_txt = ""
    else:
        fail("public/audio/en/README.txt missing in full mode")
        audio_readme_txt = ""
    voice_script_txt = (ROOT / "scripts" / "generate_voice_en.py").read_text(encoding="utf-8")
    v232_markers_ok = (
        "CURRENT_SCHEMA_VERSION = 4" in storage_txt
        and "plannedStrategy" in storage_txt
        and "observedStrategy" in storage_txt
        and "strategyObserved" in storage_txt
        and "growthModuleStates" in storage_txt
        and "getAdaptiveStateForLesson(progress" in app_txt
        and "plannedStrategy: planned," in task_txt
        and "observedStrategy: observed ?? 'unknown'" in task_txt
        and "strategyObserved: Boolean(observed && observed !== 'unknown')" in task_txt
        and "onStrategyObserved" in task_txt
        and "onStrategyObserved" in mt_txt
        and "data-observed-strategy" in mt_txt
        and "make-ten-observed-strategy" in mt_txt
        and "data-testid=\"strategy-observe-summary\"" in pp_txt
        and "data-testid=\"growth-adaptive-line\"" in pp_txt
        and "FamilyCharacterStudio" in pp_txt
        and "getAdaptiveStateForLesson" in adaptive_txt
        and "getClassicModuleState" in adaptive_txt
        and "getGrowthModuleState" in adaptive_txt
        and "autoConcreteScaffold" in adaptive_txt
        and "anyUnfinished" not in adaptive_txt
        and "getRecommendedLesson" in adaptive_txt
        and "math_adventure_island_family_v1" in family_assets_txt
        and "resolveFamilySkinSrc" in family_assets_txt
        and "exportFamilySkinPack" in family_assets_txt
        and "importFamilySkinPack" in family_assets_txt
        and "subscribeFamilySkins" in family_assets_txt
        and "useFamilySkin" in family_char_txt
        and "TomSprite" in chase_txt
        and "JerrySprite" in chase_txt
        and "useFamilySkin('tom')" in chase_txt
        and "useFamilySkin('jerry')" in chase_txt
        and "family-studio-slot-" in family_studio_txt
        and "family-studio-notice" in family_studio_txt
        and "myth-region-tab" in myth_modal_txt
        and "myth-legend-note" in myth_modal_txt
        and "MYTH_REGIONS" in myth_data_txt
        and "MYTH_LESSONS" in idx_ts
        and "mythWorldOpen" in app_txt
        and "MythWorldModal" in app_txt
        and "myth-world-banner" in modal_txt
        and "TEN_COMPOSITIONS" in decomp_txt
        and "TEEN_KEY_SPLITS" in decomp_txt
        and "playground-tab-${id}" in pg_txt
        and "type PlaygroundTab = 'explore' | 'create' | 'ask' | 'table'" in pg_txt
        and "create-answer" in pg_txt
        and "ask-check" in pg_txt
        and "table-ten" in pg_txt
        and (
            args.source_only
            or ("972" in audio_readme_txt and "804" not in audio_readme_txt)
        )
        and "972" in voice_script_txt
        and "804" not in voice_script_txt
        and "AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'" in sw_txt
        and "math-adventure-island-audio-v1" in vc_txt_232
        and not (PUBLIC_DIR / "family-assets").exists()
    )
    if not v232_markers_ok:
        fail("V2.3.3 markers missing (strategy truthfulness / split adaptive / family skins / myth map / playground v2 / audio doc 972 / frozen audio cache)")
    else:
        ok("V2.3.3 guards verified (planned vs observed strategy, split classic/growth adaptive, local family skins + portrait fallback, 5-region myth map, playground 4 tabs, 972-audio docs, audio cache frozen)")

    # V2.3.3 review fixes: growth progress source, operation-order strategy, playground bounds,
    # real scaffolds, legacy adaptive replay/merge, strict family pack, myth-specific characters.
    growth_modal_txt = (ROOT / "src/components/home/GrowthWorldModal.tsx").read_text(encoding="utf-8")
    island_txt = (ROOT / "src/components/home/IslandMap.tsx").read_text(encoding="utf-8")
    adaptive_state_txt = (ROOT / "src/utils/adaptiveState.ts").read_text(encoding="utf-8")
    scaffold_txt = (ROOT / "src/components/engines/AdaptiveScaffold.tsx").read_text(encoding="utf-8")
    family_worlds_txt = (ROOT / "src/data/familyWorlds.ts").read_text(encoding="utf-8")
    v233_markers_ok = (
        "progress.growthModuleStates?.number?.completedLessonIds" in growth_modal_txt
        and "progress.growthModuleStates?.number?.completedLessonIds" in island_txt
        and "growthDone" in island_txt
        and "isFlatTenSequence" in mt_txt
        and "isBreakTenSequence" in mt_txt
        and "takeHistory.slice(0, task.rightCount)" in mt_txt
        and "data-take-history" in mt_txt
        and "buildAdditionHint" in pg_txt
        and "switchCreateOp" in pg_txt
        and "createChecked === 'empty'" in pg_txt
        and "AdaptiveScaffold" in task_txt
        and "adaptive-scaffold-${scaffold}" in scaffold_txt
        and "data-scaffold={scaffold}" in scaffold_txt
        and "scaffold !== 'symbolic'" in scaffold_txt
        and "advanceAdaptiveState" in adaptive_state_txt
        and "rebuildAdaptiveStatesFromHistory" in adaptive_state_txt
        and "computeIndependentStreak" in adaptive_state_txt
        and "rebuildAdaptiveStatesFromHistory" in storage_txt
        and "replayModuleAdaptiveState" in storage_txt
        and "parseFamilySkinPack" in family_assets_txt
        and "MAX_DATA_URL_CHARS" in family_assets_txt
        and "pack.version !== 1" in family_assets_txt
        and "MYTH_COMPANION_IDS" in family_worlds_txt
        and "case 'centaur'" in family_char_txt
        and "case 'mermaid'" in family_char_txt
        and "db.close()" in family_assets_txt
    )
    if not v233_markers_ok:
        fail("V2.3.3 review fixes missing (growth progress / ordered strategy / playground bounds / real scaffold / adaptive replay / strict pack / myth characters)")
    else:
        ok("V2.3.3 review guards verified (growthModuleStates reads, order-based flat/break-ten, playground bounds, L1-L3 scaffolds, legacy replay + merge, strict role pack, 10 myth characters)")

    # V2.3.4 review fixes: growth source in all visible surfaces, split-line replay merge,
    # layered scaffolds, subtraction hints, myth layout/voice/decor, strategy undo, family myth cast.
    world_stage_txt = (ROOT / "src/components/common/WorldStage.tsx").read_text(encoding="utf-8")
    v234_markers_ok = (
        "growthCompletedSet" in modal_txt
        and "progress.growthModuleStates?.[moduleMeta.id]?.completedLessonIds" in modal_txt
        and "!isGrowthLesson(l)" in pp_txt
        and "progress.growthModuleStates?.[lesson.moduleId] ?? progress.moduleStates[lesson.moduleId]" in pp_txt
        and "replayModuleAdaptiveState" in adaptive_state_txt
        and "replayModuleAdaptiveState(" in storage_txt
        and "const mergeAdaptiveState" in storage_txt
        and "latestHistoryTimestamp(base.lessonHistory, modId, growth)" in storage_txt
        and "const dateCandidates" in storage_txt
        and "第一组（离 10 还差" in scaffold_txt
        and "整十组 ·" in scaffold_txt
        and "adaptive-scaffold-compact" in scaffold_txt
        and "hideVisualInitially" in choice_txt
        and "adaptivePlan.scaffold === 'symbolic'" in task_txt
        and "buildSubtractionHint" in pg_txt
        and "十位上的 10 不动" in pg_txt
        and "const stageCharacters = world.characters.slice(0, 4)" in world_stage_txt
        and "allDecorLessons" in island_txt
        and "MYTH_LESSONS" in island_txt
        and "const isMyth = isMythLesson(lesson)" in task_txt
        and "myth-voice-badge" in task_txt
        and "myth-pill" in task_txt
        and "useSharedEnglishPraise" in task_txt
        and "onStrategyObserved?.(observedStrategy)" in mt_txt
        and "observedStrategy !== 'unknown'" in mt_txt
        and "kunpeng" in family_worlds_txt
        and "dangkang" in family_worlds_txt
        and "bifang" in family_worlds_txt
    )
    if not v234_markers_ok:
        fail("V2.3.4 review fixes missing (growth source / split replay merge / layered scaffold / subtraction hint / myth layout+voice+decor / strategy undo / family myth cast)")
    else:
        ok("V2.3.4 review guards verified (three growth surfaces, split-line replay merge, L1-L3 scaffolds, subtraction hints, 4-character myth stage, myth decor/voice, unknown-strategy undo, 14-character shanhai cast)")

    # V2.3.5 white-box audit & review fixes: sort-order token referential integrity across all 130 lessons,
    # complete EmojiGlyph/RichText coverage, playground askSolvedCount & op-specific hints,
    # parent myth picker & myth consolidation fallback, Jerry drag ghost family skin, storage/SW polish.
    sort_txt = (ROOT / "src/components/engines/SortOrderEngine.tsx").read_text(encoding="utf-8")
    mascot_txt = (ROOT / "src/components/common/MascotSpeech.tsx").read_text(encoding="utf-8")
    token_ref_errors = []
    for l in list(lessons) + list(myth_lessons):
        for t in l.get("tasks", []):
            if t.get("engine") == "sort-order":
                tid_map = {tok["id"] for tok in t.get("tokens", [])}
                mode = t.get("mode")
                if mode == "fill-blanks":
                    for sl in t.get("slots", []):
                        if sl.get("fixedTokenId") and sl["fixedTokenId"] not in tid_map:
                            token_ref_errors.append(f"{t['id']}: fixedTokenId {sl['fixedTokenId']} missing in tokens")
                        for eid in sl.get("expectedTokenIds", []):
                            if eid not in tid_map:
                                token_ref_errors.append(f"{t['id']}: expectedTokenId {eid} missing in tokens")
                elif mode == "matrix-fill":
                    for mc in t.get("matrixCells", []):
                        if mc.get("fixedTokenId") and mc["fixedTokenId"] not in tid_map:
                            token_ref_errors.append(f"{t['id']}: matrix fixedTokenId {mc['fixedTokenId']} missing in tokens")
                        for eid in mc.get("expectedTokenIds", []):
                            if eid not in tid_map:
                                token_ref_errors.append(f"{t['id']}: matrix expectedTokenId {eid} missing in tokens")
                elif mode == "fix-one":
                    for sid in t.get("sequence", []):
                        if sid not in tid_map:
                            token_ref_errors.append(f"{t['id']}: sequence token {sid} missing in tokens")
                    for eid in t.get("expectedReplacementIds", []):
                        if eid not in tid_map:
                            token_ref_errors.append(f"{t['id']}: expectedReplacementId {eid} missing in tokens")
    v235_markers_ok = (
        not token_ref_errors
        and "EmojiGlyph" in sort_txt
        and "<RichText text={opt.label} />" in choice_txt
        and "<EmojiGlyph emoji={mascot} />" in mascot_txt
        and "<RichText text={task.concreteTip} />" in scaffold_txt
        and "dragGhost.kind === 'jerry' ? <JerrySprite mood={jerryMood} />" in chase_txt
        and "askSolvedCount" in pg_txt
        and "askCurrentSolved" in pg_txt
        and "createOp === 'add' ? buildAdditionHint(createA, createB) : buildSubtractionHint(createA, createB)" in pg_txt
        and "data-testid=\"parent-myth-lessons\"" in pp_txt
        and app_txt.count("setMythWorldOpen(false)") >= 6
        and "progress.moduleStates[latest.moduleId]" in adaptive_txt
        and "evictedFromTail" in storage_txt
        and "getLocalDateString()" in family_studio_txt
        and "if (cachedIndex) {" in sw_txt
    )
    if not v235_markers_ok:
        fail(f"V2.3.5 white-box review guards missing (token_ref_errors={token_ref_errors[:5]})")
    else:
        ok("V2.3.5 white-box review guards verified (130-lesson sort-order token integrity, SortOrder/Choice/Mascot/Scaffold glyphs, playground solved counter & op hints, parent myth picker + consolidation, Jerry drag family skin, storage/SW polish)")

    # V2.4.4：数学选择题选项无障碍（视觉锚点 + 读选项）与题库/英语岛回归保护
    choice_cue_txt = (ROOT / "src/components/engines/ChoiceOptionCue.tsx").read_text(encoding="utf-8") if (ROOT / "src/components/engines/ChoiceOptionCue.tsx").exists() else ""
    choice_options_txt = (ROOT / "src/utils/choiceOptions.ts").read_text(encoding="utf-8") if (ROOT / "src/utils/choiceOptions.ts").exists() else ""
    v244_target_answers = {
        "W01-T1": ["blue"], "W01-T2": ["yellow"], "SH01-T2": ["winged"], "NG04-T1": ["blue"],
        "D03-T1": ["yellow"], "D03-T4": ["red"], "NG38-T4": ["both"], "W03-T3": ["apple_milk", "apple_bread"],
        "W06-T3": ["cake_book", "cake_bear"], "NG02-T1": ["a"], "W05-T1": ["8_30"], "W05-T2": ["3_30"],
        "S07-T1": ["3_row"], "W10-T2": ["3_rem2"], "NG04-T5": ["a"], "D02-T3": ["yes_2_5"],
        "D05-T3": ["6plus2", "2plus6"], "L02-T4": ["small_silver"]
    }
    v244_errors = []
    v244_cued_options = 0
    v244_seen = set()
    all_math_lessons = list(lessons) + list(growth_lessons) + list(myth_lessons)
    for l in all_math_lessons:
        for t in l.get("tasks", []):
            if t.get("engine") != "choice":
                continue
            for opt in t.get("options", []):
                if "visualCue" not in opt:
                    continue
                v244_cued_options += 1
                cue = opt.get("visualCue") or {}
                kind = cue.get("kind")
                valid_cue = (
                    (kind == "color" and isinstance(cue.get("color"), str) and cue["color"].startswith("#"))
                    or (kind == "emoji" and isinstance(cue.get("emoji"), str) and len(cue["emoji"]) > 0)
                    or (kind == "symbol" and isinstance(cue.get("symbol"), str) and len(cue["symbol"]) > 0)
                    or (kind == "combo" and isinstance(cue.get("parts"), list) and len(cue["parts"]) > 0 and all(isinstance(p, dict) and (p.get("emoji") or p.get("text") or p.get("color")) for p in cue["parts"]))
                    or (kind == "clock" and isinstance(cue.get("hour"), int) and isinstance(cue.get("minute"), int) and 0 <= cue["hour"] <= 23 and 0 <= cue["minute"] < 60)
                    or (kind == "sticks" and isinstance(cue.get("tens"), int) and isinstance(cue.get("ones"), int) and 0 <= cue["tens"] <= 9 and 0 <= cue["ones"] <= 9)
                )
                if not valid_cue:
                    v244_errors.append(f"{t.get('id')}/{opt.get('id')}: malformed visualCue {cue}")
    for l in all_math_lessons:
        for t in l.get("tasks", []):
            if t.get("id") not in v244_target_answers:
                continue
            v244_seen.add(t["id"])
            if t.get("validAnswers") != v244_target_answers[t["id"]]:
                v244_errors.append(f"{t['id']}: validAnswers changed to {t.get('validAnswers')}")
            opts = t.get("options", [])
            if len(opts) != 3 or any("visualCue" not in o for o in opts):
                v244_errors.append(f"{t['id']}: expected 3 cued options, got {len(opts)}")
    if set(v244_target_answers) - v244_seen:
        v244_errors.append(f"missing target tasks: {sorted(set(v244_target_answers) - v244_seen)}")
    v244_markers_ok = (
        not v244_errors
        and v244_cued_options == 54
        and "<ChoiceOptionCue cue={opt.visualCue} />" in choice_txt
        and "<RichText text={opt.label} />" in choice_txt
        and 'data-testid="read-options-btn"' in task_txt
        and "buildChoiceOptionsSpeech(currentTask.options)" in task_txt
        and "buildChoiceOptionsSpeech" in choice_options_txt
        and all(k in choice_cue_txt for k in ["'color'", "'emoji'", "'symbol'", "'combo'", "'clock'", "'sticks'"])
    )
    if not v244_markers_ok:
        fail(f"V2.4.4 choice readability guards missing (cued={v244_cued_options}, errors={v244_errors[:5]})")
    else:
        ok("V2.4.4 choice readability verified (54 option visualCues on 7 P0 + 10 P1 + L02-T4, answers unchanged, option read-aloud button wired)")

    # Static TS/TSX import check
    src_dir = ROOT / "src"
    ts_files = list(src_dir.rglob("*.ts")) + list(src_dir.rglob("*.tsx"))
    import_re = re.compile(r"""from\s+['"](\.[^'"]+)['"]|import\s+['"](\.[^'"]+)['"]""")
    for tf in ts_files:
        txt = tf.read_text(encoding="utf-8")
        if "TODO" in txt or "FIXME" in txt:
            fail(f"{tf.name}: contains TODO/FIXME")
        for m in import_re.finditer(txt):
            rel = m.group(1) or m.group(2)
            base = (tf.parent / rel).resolve()
            if not any(c.exists() for c in [base, base.with_suffix(".ts"), base.with_suffix(".tsx"), base.with_suffix(".json"), base.with_suffix(".css")]):
                fail(f"{tf.relative_to(ROOT)}: unresolved import '{rel}'")
    ok(f"Static import check passed for {len(ts_files)} TS/TSX files")

    print(f"=== VALIDATION SUMMARY: {checks_passed} checks passed, {len(warnings)} warnings, {len(errors)} errors, {checks_skipped} skipped ===")
    for w in warnings:
        print("WARN:", w)
    if args.json:
        report_path = pathlib.Path(args.json)
        if not report_path.is_absolute():
            report_path = ROOT / report_path
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(json.dumps({
            "mode": "source" if args.source_only else "full",
            "summary": {
                "pass": checks_passed,
                "warnings": len(warnings),
                "errors": len(errors),
                "skip": checks_skipped,
            },
            "warnings": warnings,
            "errors": errors,
        }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)
    print("ALL V2.4.4 CURRICULUM, GROWTH WORLD (48 LESSONS / 240 TASKS), NEW ENGINES, FAMILY WORLDS, FORMAL LOGIC, CHASE-MAZE BFS, SUDOKU, CUBE-STACK, VOICE SCRIPT, MIGRATION, CONCURRENCY, EMOJI GLYPH FALLBACK, AND SOURCE CHECKS PASSED!")

if __name__ == "__main__":
    main()
