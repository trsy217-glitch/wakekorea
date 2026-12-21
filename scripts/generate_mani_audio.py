import asyncio
import os
import edge_tts

OUT_DIR = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\audio\mani"

# Exact Azure Neural child-fairy voice settings matched to winekorea's Fairy Mani
VOICES = {
    "ko": ("ko-KR-SunHiNeural", "+5%", "+18Hz"),
    "en": ("en-US-AnaNeural", "+5%", "+10Hz"),
    "ja": ("ja-JP-NanamiNeural", "+5%", "+15Hz"),
    "zh-TW": ("zh-TW-HsiaoChenNeural", "+5%", "+15Hz"),
}

# Pure, factual, customer-facing WAKE Korea explanations ONLY — zero meta/filler text!
SCRIPTS = {
    "ko": {
        "wellness": "안녕하세요, 마니입니다. 웨이크코리아 웰니스 라운지에 오신 것을 환영해요. 아침 운동 후 웨이크핏으로 상쾌하게 하루를 열어 보세요. 뒤쪽 웨이크코리아 문으로 들어가면 브랜드 공간이 펼쳐집니다.",
        "gallery": "웨이크코리아의 세 가지 핵심 공간을 안내해 드릴게요. 1번 웰니스제품 쇼룸, 2번 비즈니스 아카데미, 3번 비움 프로그램 중 원하시는 공간을 선택해 보세요.",
        "showroom": "웰니스제품 쇼룸입니다. 왼쪽 건강식품관과 오른쪽 뷰티관으로 나누어져 있어요. 궁금한 제품을 선택하시면 자세한 안내와 구매를 도와드릴게요.",
        "academy": "비즈니스 아카데미입니다. 비움 채움 깨움, 보상플랜, 웨이크코리아 비전을 확인하실 수 있어요. 관심 있는 주제를 선택해 보세요.",
        "emptying": "비움 프로그램 공간입니다. 정기적인 몸속 청소는 나의 삶을 바꿉니다. 가벼워지고 깨끗해진 몸은 정신을 깨우고, 라이프스타일의 변화를 가져다 줄것입니다.",
        "prod_blackzyme": "비건 인증 식물성 복합 발효 효소 블랙자임 플러스입니다. 엄선된 식물 유래 효소로 편안한 소화와 매일의 활력을 돕습니다.",
        "prod_wayxel-cream": "식물성 피디알엔 성분이 피부 장벽을 부드럽게 감싸 탄탄하게 가꾸어 주는 웨이셀 배리어 리페어 크림입니다.",
        "prod_wayxel-booster": "삼중 히알루론산 복합체로 피부 깊숙이 투명한 수분 광채를 채워 주는 웨이셀 시그널 부스터입니다.",
        "prod_wave-fit": "천연 유래 추출물과 구 킬로칼로리 저칼로리 포뮬러로 아침 운동 후 가벼운 밸런스를 돕는 웨이크 웨이브 핏입니다.",
        "prod_cleanzyme": "산야초와 과채류 식물 유래 효소를 담아 매일 산뜻한 비움을 돕는 웨이크 클린자임입니다.",
    },
    "en": {
        "wellness": "Hello, I am Mani. Welcome to the WAKE Korea Wellness Lounge. Enjoy WAKE Fit after your morning workout, and step through the WAKE Korea door ahead.",
        "gallery": "Explore WAKE Korea's three core spaces: Wellness Product Showroom, Business Academy, and Emptying Program. Choose any space to enter.",
        "showroom": "Welcome to the Wellness Product Showroom, featuring our Health Food Wing on the left and Beauty Wing on the right. Select any product for details and direct purchase.",
        "academy": "Welcome to the Business Academy. Explore Empty Fill Awaken, our Compensation Plan, and WAKE Korea Vision.",
        "emptying": "Welcome to the Emptying Program retreat. Regular inner cleansing transforms your life. A lighter, purified body awakens the mind and lets you experience a true lifestyle transformation.",
        "prod_blackzyme": "BlackZyme Plus is our vegan botanical fermented enzyme blend supporting comfortable digestion and daily metabolic vitality.",
        "prod_wayxel-cream": "WAYXEL Barrier Repair Cream gently fortifies and calms the skin barrier with Phyto VENO PDRN.",
        "prod_wayxel-booster": "WAYXEL Signal Booster unites Phyto VENO PDRN and Triple Hyaluronic Complex for deep luminous hydration.",
        "prod_wave-fit": "WAKE WAVE FIT is a light nine-calorie botanical wellness drink crafted for post-workout balance.",
        "prod_cleanzyme": "WAKE CLEAN ZYME blends wild herbs and botanical enzymes to support a refreshing daily inner cleanse.",
    },
    "ja": {
        "wellness": "こんにちは、マニです。ウェイクコリア・ウェルネスラウンジへようこそ。朝の運動後にウェイクフィットを楽しみ、奥の扉からお進みください。",
        "gallery": "ウェイクコリアの3つの空間をご案内します。ウェルネス製品ショールーム、ビジネスアカデミー、ビウムプログラムからお選びください。",
        "showroom": "ウェルネス製品ショールームです。左が健康食品館、右がビューティー館となっております。気になる製品を選ぶと詳細とご購入へご案内します。",
        "academy": "ビジネスアカデミーです。空・満・覚醒、報酬プラン、ウェイクコリア・ビジョンをご覧いただけます。",
        "emptying": "ビウムプログラムの空間です。定期的な体内のクレンズがあなたの人生を変えます。軽やかで澄みわたる体は精神を目覚めさせ、ライフスタイルの変化を体験してください。",
        "prod_blackzyme": "ヴィーガン認証の植物性複合発酵酵素、ブラックザイムプラスです。毎日の健やかな消化とリズムを支えます。",
        "prod_wayxel-cream": "植物由来の成分が肌バリアをやさしく整える、ウェイセル バリアリペアクリームです。",
        "prod_wayxel-booster": "トリプルヒアルロン酸が角質層まで透明感あふれる潤いを届ける、ウェイセル シグナルブースターです。",
        "prod_wave-fit": "1包9キロカロリーの軽やかな植物エキス配合ドリンク、ウェイク ウェーブフィットです。",
        "prod_cleanzyme": "山野草や果菜類由来の植物酵素で毎日の軽やかなクレンズを助ける、ウェイク クリーンザイムです。",
    },
    "zh-TW": {
        "wellness": "您好，我是馬尼。歡迎來到 WAKE Korea 養生空間。晨間運動後享用 WAKE Fit，推開後方大門即可探索更多品牌空間。",
        "gallery": "為您介紹 WAKE Korea 三大主題空間：養生產品展示廳、商業學院與淨空體驗計畫，請選擇您想參觀的空間。",
        "showroom": "歡迎來到養生產品展示廳，左側為健康食品館，右側為美妝保養館。點選產品即可查看詳情並前往購買。",
        "academy": "歡迎來到商業學院。您可以在此了解淨空充盈喚醒、獎勵制度與 WAKE Korea 願景。",
        "emptying": "歡迎來到淨空體驗計畫空間。定期的體內淨化將改變你的人生。變得輕盈潔淨的身體能喚醒心靈，親身體驗生活方式的美好蛻變。",
        "prod_blackzyme": "黑酵素 BlackZyme Plus 為純素認證植物複合發酵酵素，溫和幫助消化並維持每日活力。",
        "prod_wayxel-cream": "WAYXEL 屏障修護霜結合植物性修護成分，溫柔包覆並強韌肌膚屏障。",
        "prod_wayxel-booster": "WAYXEL 肌底喚活精華融合三重玻尿酸，為肌膚喚醒澄澈水潤光采。",
        "prod_wave-fit": "WAKE WAVE FIT 採用天然植物萃取與輕盈 9 大卡配方，為晨間運動後帶來平衡活力。",
        "prod_cleanzyme": "WAKE CLEAN ZYME 嚴選山野草與蔬果發酵植物酵素，幫助每日清爽淨化。",
    },
}


async def gen_one(lang: str, key: str, text: str):
    voice, rate, pitch = VOICES[lang]
    folder = os.path.join(OUT_DIR, lang)
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, f"{key}.mp3")
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(path)


async def main():
    tasks = []
    for lang, items in SCRIPTS.items():
        for key, text in items.items():
            tasks.append(gen_one(lang, key, text))
    for i in range(0, len(tasks), 5):
        await asyncio.gather(*tasks[i:i + 5])
        print(f"Generated {min(i + 5, len(tasks))}/{len(tasks)} Mani audio files")


if __name__ == "__main__":
    asyncio.run(main())
