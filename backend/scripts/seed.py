"""架空データの投入（詳細設計書 4.5）。

backend フォルダで実行する：  .venv\\Scripts\\python.exe -m scripts.seed

接続先（DATABASE_URL）の全データを削除してから、実行した日を基準にした架空データを入れる。
誤って実行しないよう、接続先を表示して「yes」と入力したときだけ処理を続ける。
"""

from datetime import date, time, timedelta

from sqlalchemy import delete

from app import rules
from app.database import SessionLocal, engine
from app.models import Child, Schedule, ScheduleChild


def _confirm() -> bool:
    database = engine.url.database
    print(f"接続先のデータベース：{database}（{engine.url.host}）")
    print("警告：このデータベースの子ども・予定を【全件削除】してから、架空データを入れます。")
    answer = input("続ける場合は yes と入力してください：").strip()
    return answer == "yes"


def _schedule(title, category, day, time_type, children, start=None, end=None, completed=(), **extra):
    schedule = Schedule(
        title=title,
        category=category,
        schedule_date=day,
        time_type=time_type,
        start_time=start,
        end_time=end,
        **extra,
    )
    schedule.links = [ScheduleChild(child=c, is_completed=c in completed) for c in children]
    return schedule


def seed() -> None:
    today = rules.today()
    d = lambda days: today + timedelta(days=days)  # noqa: E731

    haruto = Child(
        name="はると", birth_status="born", birth_date=date(today.year - 3, 10, 15), theme_color="sky",
        gender="boy", blood_type="unknown", school_name="ひまわり保育園", allergy_status="yes",
        allergy_types="卵", allergy_notes="加熱した卵は少量なら食べられる", family_doctor="みどり小児科",
    )
    sakura = Child(
        name="さくら", birth_status="born", birth_date=d(-245), theme_color="sakura",
        gender="girl", allergy_status="unknown", family_doctor="みどり小児科",
    )
    baby = Child(name="赤ちゃん", birth_status="expected", due_date=d(60), theme_color="lavender",
                 memo="名前はまだ考え中")

    schedules = [
        _schedule("予防接種（4種混合）", "vaccination", d(-3), "timed", [haruto, sakura],
                  time(10, 0), time(11, 0), completed=[sakura], location="みどり小児科",
                  belongings="母子手帳、保険証、診察券"),
        _schedule("小児科の定期受診", "hospital", d(-10), "timed", [haruto], time(9, 30), time(10, 0),
                  completed=[haruto]),
        _schedule("保育園の申込書提出", "submission", today, "timed", [sakura], end=time(9, 0),
                  location="市役所 子育て支援課"),
        _schedule("ベビー用品の購入", "pregnancy", today, "all_day", [baby], belongings="買い物リスト"),
        _schedule("歯医者", "hospital", today, "timed", [haruto, sakura], time(15, 0), time(15, 30)),
        _schedule("スイミング", "lesson", d(1), "timed", [haruto], time(16, 0), time(17, 0),
                  belongings="水着、タオル、ゴーグル"),
        _schedule("妊婦健診", "pregnancy", d(3), "undecided", [baby], memo="時間は病院から連絡がある"),
        _schedule("保育園の発表会", "nursery_event", d(5), "all_day", [haruto, sakura],
                  location="ひまわり保育園", belongings="カメラ"),
        _schedule("10か月健診", "health_checkup", d(10), "timed", [sakura], time(13, 0), time(14, 0),
                  location="市保健センター", belongings="母子手帳、問診票"),
        _schedule("家族で動物園", "family_event", d(14), "all_day", [haruto, sakura]),
    ]

    with SessionLocal() as db:
        # 全件削除と投入を 1 つのトランザクションで行う
        db.execute(delete(ScheduleChild))
        db.execute(delete(Schedule))
        db.execute(delete(Child))
        db.add_all([haruto, sakura, baby, *schedules])
        db.commit()
    print(f"架空データを入れました（子ども 3 人、予定 {len(schedules)} 件、基準日 {today}）。")


if __name__ == "__main__":
    if _confirm():
        seed()
    else:
        print("中止しました。データは変更していません。")
