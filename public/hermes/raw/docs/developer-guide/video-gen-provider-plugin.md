---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "動画生成プロバイダプラグイン"
description: "Hermes Agent 向けの動画生成バックエンドプラグインを作る方法"
upstream_path: developer-guide/video-gen-provider-plugin.md
upstream_blob: 4cc40876d640e1675e87fe4d1c87830000a50771
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/video-gen-provider-plugin
---

# 動画生成プロバイダプラグインを作る {#building-a-video-generation-provider-plugin}

:::caution 旧来のネイティブ API
`ctx.register_video_gen_provider` は、Python プラグインでは非推奨です。[`VideoGenProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#video-gen-provider) と `plugin.provider(...)` を使ってください。まずは [Python SDK ガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)をご覧ください。
2027 年 1 月 31 日以降、プラグインカタログの CI は、この API をまだ使っている Python プラグインを拒否します。[今すぐ移行してください](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

動画生成プロバイダプラグインは、`video_generate` ツールの呼び出しをすべて引き受けるバックエンドを登録します。組み込みのプロバイダ（xAI、FAL、OpenRouter、DeepInfra）もプラグインとして同梱されています。新しいものを足したい場合も、同梱のものを差し替えたい場合も、`plugins/video_gen/<name>/` にディレクトリを 1 つ置くだけです。

:::tip
動画生成は [画像生成プロバイダプラグイン](/hermes/docs/developer-guide/image-gen-provider-plugin/) とほぼ 1 行ずつ対応した作りになっています。画像生成のバックエンドを作ったことがあるなら、形はもう分かっているはずです。違うのは主に 2 点で、対応するモダリティ・アスペクト比・尺を伝える `capabilities()` メソッドがあることと、振り分けの決まりごと（`image_url` を渡せば画像から動画、渡さなければテキストから動画。どちらのエンドポイントを使うかはプロバイダが内部で選びます）があることです。
:::

## 1 つにまとまった入り口 {#the-unified-surface}

`video_generate` ツールは、渡された素材に応じて操作を選びます。

- **テキストから動画** — `prompt` だけを指定して呼び出します。プロバイダはテキストから動画を作るエンドポイントへ振り分けます。
- **画像から動画** — `prompt` と `image_url` を指定して呼び出します。プロバイダは画像から動画を作るエンドポイントへ振り分けます。

- **参照からの動画生成** — 参照のリストを 1 つ以上渡します。最初のフレームを指定する場合と違い、冒頭の構図を固定せずに、人物の同一性、画風、動き、音の手がかりを与えられます。
- **編集または延長** — 対応するファミリーでは、`video_url` を `model_options.operation` と一緒に渡します。Seedance 2.5 と 2.6 では、代わりに参照クリップと `model_options.task` を使います（後述）。Muse Video 2 は、`reference_video_urls` の先頭のクリップを編集します。
- **話すアバター** — アバター用のモデルに、画像と音声トラックを渡します。

## 見つけ方 {#how-discovery-works}

Hermes は動画生成のバックエンドを次の 3 か所から探します。

1. **同梱** — `<repo>/plugins/video_gen/<name>/`（`kind: backend` として自動で読み込まれます）
2. **ユーザー** — `~/.hermes/plugins/video_gen/<name>/`（`plugins.enabled` で自分から有効にします）
3. **Pip** — `hermes_agent.plugins` のエントリポイントを宣言したパッケージ

各プラグインの `register(ctx)` 関数が `ctx.register_video_gen_provider(...)` を呼びます。実際に使うプロバイダは `config.yaml` の `video_gen.provider` で決まります。`hermes tools` の Video Generation から選べば、その場で案内が出ます。`image_generate` と違って、こちらにはツリー内に残った古いバックエンドはなく、どのプロバイダもプラグインです。

## ディレクトリ構成 {#directory-structure}

```
plugins/video_gen/my-backend/
├── __init__.py      # VideoGenProvider subclass + register()
└── plugin.yaml      # Manifest with kind: backend
```

## VideoGenProvider の抽象基底クラス {#the-videogenprovider-abc}

`agent.video_gen_provider.VideoGenProvider` を継承します。必須なのは `name` プロパティと `generate()` メソッドです。

```python
# plugins/video_gen/my-backend/__init__.py
from typing import Any, Dict, List, Optional
import os

from agent.video_gen_provider import (
    VideoGenProvider,
    error_response,
    success_response,
)

class MyVideoGenProvider(VideoGenProvider):
    @property
    def name(self) -> str:
        return "my-backend"

    @property
    def display_name(self) -> str:
        return "My Backend"

    def is_available(self) -> bool:
        return bool(os.environ.get("MY_API_KEY"))

    def list_models(self) -> List[Dict[str, Any]]:
        # Each entry is a model FAMILY — a name the user picks once.
        # Your provider's generate() routes within the family based on
        # whether image_url was passed.
        return [
            {
                "id": "fast",
                "display": "Fast",
                "speed": "~30s",
                "strengths": "Cheapest tier",
                "price": "$0.05/s",
                "modalities": ["text", "image"],  # advisory
            },
        ]

    def default_model(self) -> Optional[str]:
        return "fast"

    def capabilities(self) -> Dict[str, Any]:
        return {
            "modalities": ["text", "image"],
            "aspect_ratios": ["16:9", "9:16"],
            "resolutions": ["720p", "1080p"],
            "min_duration": 1,
            "max_duration": 10,
            "supports_audio": False,
            "supports_negative_prompt": True,
            "max_reference_images": 0,
        }

    def get_setup_schema(self) -> Dict[str, Any]:
        return {
            "name": "My Backend",
            "badge": "paid",
            "tag": "Short description shown in `hermes tools`",
            "env_vars": [
                {
                    "key": "MY_API_KEY",
                    "prompt": "My Backend API key",
                    "url": "https://mybackend.example.com/keys",
                },
            ],
        }

    def generate(
        self,
        prompt: str,
        *,
        model: Optional[str] = None,
        image_url: Optional[str] = None,
        reference_image_urls: Optional[List[str]] = None,
        duration: Optional[int] = None,
        aspect_ratio: str = "16:9",
        resolution: str = "720p",
        negative_prompt: Optional[str] = None,
        audio: Optional[bool] = None,
        seed: Optional[int] = None,
        **kwargs: Any,  # always ignore unknown kwargs for forward-compat
    ) -> Dict[str, Any]:
        # ROUTE: image_url presence picks the endpoint.
        if image_url:
            endpoint = "my-backend/image-to-video"
            modality_used = "image"
        else:
            endpoint = "my-backend/text-to-video"
            modality_used = "text"

        # ... call your API ...

        return success_response(
            video="https://your-cdn/output.mp4",
            model=model or "fast",
            prompt=prompt,
            modality=modality_used,
            aspect_ratio=aspect_ratio,
            duration=duration or 5,
            provider=self.name,
        )

def register(ctx) -> None:
    ctx.register_video_gen_provider(MyVideoGenProvider())
```

## プラグインのマニフェスト {#the-plugin-manifest}

```yaml
# plugins/video_gen/my-backend/plugin.yaml
name: my-backend
version: 1.0.0
description: "My video generation backend"
author: Your Name
kind: backend
requires_env:
  - MY_API_KEY
```

## `video_generate` のスキーマ {#the-video_generate-schema}

このツールのスキーマは、どのバックエンドでも同じ 1 つです。省略できるパラメータは、設定したモデルの `capabilities()` が宣言している場合にだけ現れます。

| パラメータ | 何をするか |
|---|---|
| `prompt` | 文章での指示（必須。Kling のストーリーボードを渡すときは `""` にします） |
| `model_options` | モデル固有の設定。`capabilities()` が、項目の決まったオブジェクトとして示します |
| `image_url` | 指定すると画像から動画、省くとテキストから動画になります |
| `end_image_url` | 画像から動画を作るときの最後のフレーム（`supports_end_image`） |
| `camera_motion` | モデルが持つ選択肢から選ぶカメラワークのプリセット 1 つ（`camera_motions`） |
| `reference_image_urls` | 参照画像。最大 `max_reference_images` 枚（`min_reference_images` があれば、その枚数以上） |
| `reference_video_urls` | 参照動画クリップ。最大 `max_reference_videos` 本 |
| `reference_audio_urls` | 参照音声クリップ。最大 `max_reference_audios` 本 |
| `duration` | 秒数。範囲はプロバイダが丸めます |
| `aspect_ratio` | `"16:9"`、`"9:16"`、`"1:1"` など。範囲はプロバイダが丸めます |
| `resolution` | `"480p"` / `"540p"` / `"720p"` / `"1080p"`。範囲はプロバイダが丸めます |
| `negative_prompt` | 出したくない内容（Pixverse と Kling のみ） |
| `audio` | 音声つきで生成します（Veo3 と Pixverse の該当プラン） |
| `seed` | 同じ結果を再現するための値 |

ここに `model` のパラメータが無いのは意図的です。どのバックエンドとモデルを使うかは利用者の設定（`video_gen.provider` と `video_gen.model`）であって、エージェントが選ぶものではありません。作成した `generate()` には今までどおり `model=` が渡りますが、その値はツール層が解決した、設定どおりのモデルです。

このうちどれが実際に効くかは、プロバイダの `capabilities()` が伝えます。エージェントは使用中のバックエンドの対応内容をツール説明として受け取り、`hermes tools` でバックエンドを変えると、その説明もその場で組み直されます。

既定では、ローカルの画像パスが `generate()` にそのまま届くことはありません。ツール層が Hermes の安全確認つきのリゾルバで画像を読み込み、`data:image/...;base64,...` 形式の URL にして渡します（HTTPS の URL や、もともと `data:` 形式の URL は手を加えずにそのまま届きます）。API 側でリクエスト本文の大きさに上限がある場合は、`capabilities()` から `"max_inline_image_chars": N` を返してください。ツール層が、埋め込む画像を合計 N 文字に収まるまで縮小します。指定しなければ、画像は元の大きさのまま送られます。ローカルファイルを自分で扱うプロバイダ（FAL は、Nous のツールゲートウェイを通して fal の CDN にアップロードします）は、`"accepts_local_image_paths": True` を返せば、パスをそのまま受け取れます。FAL の入力全般に使える共通の補助関数は `tools.fal_media_inputs.prepare_media_input(value, kind="image"|"video"|"audio", managed=...)` です。ファイルの中身から種類を確かめ、アップロード時には内容を推測できない名前を付けます。入力が複数あるジョブでは、`prepare_media_batch([(value, kind), ...], managed=...)` を使うと、種類が混ざっていても、どれかをアップロードする前に全部を検証します。さらに、1 つずつ匿名の一時ファイルに置くので、同時にメモリに載る入力は 1 つだけです。ゲートウェイ経由のアップロードは、リンクを知っている人なら誰でも 24 時間アクセスできます。メディアスタジオのようにプロバイダを直接使う呼び出し元は、ローカルパスを渡すこともできます。

開始画像がモデルの画角を決める場合や、参照クリップがあるときにモデルが自分で比率を選ぶ場合は、`"aspect_ratio_follows_input": True` を返します。そうすると、呼び出し元が `aspect_ratio` を省略したとき、`generate()` にはツールの既定値 16:9 も含めて、比率が何も渡りません。

既定では、ツールは読み取れない設定を丸めるか捨てます。`"strict_duration": True` を返すと、`30.9` や `"4.5"` のように整数でない `duration` や、`min_duration`〜`max_duration` の範囲を外れた値を、ファイルを読む前に拒否します。整数の文字列や省略は、これまでどおり使えます。`"strict_controls": True` は、読み取れない `audio`、`upscale`、`seed`、`aspect_ratio`、`resolution`、`negative_prompt` を同じように拒否します。空文字列は読み取れないものとして扱います。ただし空の `negative_prompt` は、何も求めていないという意味なので例外です。省略と見なされるのは、設定が無いか null の場合だけです。`generate()` は呼び出し元から直接使われることもあるので、その中でも範囲の検査を繰り返し、選択肢を確かめてください。`agent.video_gen_provider.whole_number(name, value)` は、生の数値を同じ方法で読み取ります。

`capabilities()` では、最後のフレームとカメラワークを `"supports_end_image": True` と `"camera_motions": [...]` で、参照のリストを `"max_reference_images"`、`"max_reference_videos"`、`"max_reference_audios"` で示します（0 か未指定なら受け付けません）。モデルによって対応が違うときは、`list_models()` の各項目にも同じものを書いてください。メディアスタジオなどの呼び出し元がそれを読みます。`video_generate` は、設定したモデルが示していない入力や、上限より長いリストを、`generate()` を呼ぶ前に拒否します。それでも対応できない入力を受け取ったプロバイダは、黙って捨てずにエラーを返します。参照動画と参照音声は、渡されたままの形で `generate()` に届きます（HTTPS の URL、`data:` URL、またはローカルパス。ローカルパスは、サンドボックス化されたターミナルのバックエンドではツール層が範囲を制限します）。そのため、これらに対応するプロバイダは、ローカルファイルを自分で解決します。

### FAL での参照からの動画生成 {#reference-to-video-on-fal}

FAL を直接使う場合も Nous を経由する場合も、ネイティブの参照フィールドを、選んだエンドポイントに渡します。Nous 経由で使うには、ゲートウェイに価格が登録されている必要があります。スキーマが公開されているだけでは、課金に対応しているとは限りません。Seedance 2.0 の標準版の参照は、fal がそのエンドポイントの価格を公開していないため、直接利用だけです。Hermes が、選んだ区分を黙って変えることはありません。

| ファミリー | 画像 / 動画クリップ / 音声クリップ | 制約 |
|---|---|---|
| `seedance-2.5`、`seedance-2.6` | 30 / 10 / 10 | 合計 50 ファイル。音声だけでも可。参照動画は出力と合わせて課金されます |
| `seedance-2.0`、`seedance-2.0-mini`、`seedance-2.0-fast` | 9 / 3 / 3 | 合計 12。音声には画像か動画が必要です |
| `wan-3.0`、`wan-3.0-prime` | 10 / 5 / 5 | |
| `wan-2.6` | 0 / 3 / 0 | 動画が 1 本以上必要。5 秒か 10 秒 |
| `happy-wan`、`happy-wan-prime` | 50 / 10 / 10 | |
| `minimax-h3`、`minimax-h3-max`、`minimax-h3-max-turbo` | 9 / 3 / 3 | 合計 12 |
| `gemini-omni-flash` | 10 / 3 / 0 | |
| `muse-video-2` | 20 / 5 / 5 | 音声も含め、どの種類も単独で使えます。クリップは 1 本 4 秒以上、合計 30 秒まで |
| `kling-o3` | 7 / 0 / 0 | キャラクター要素については後述します |
| `grok-imagine`、`grok-imagine-1.5` | 7 / 0 / 0 | 画像が 1 枚以上必要。480p か 720p |
| `happy-horse` | 9 / 0 / 0 | 画像が 1 枚以上必要 |
| `veo3.1` | 3 / 0 / 0 | 8 秒のみ |
| `wan-2.7` | 3 / 3 / 0 | 合計 3。2〜10 秒 |
| `flux-3` | 10 / 0 / 0 | 画像ごとにフレーム番号を 1 つ、時刻を明示して指定します |

ローカルファイル、data URL、または取得できる HTTPS の URL を使ってください。ローカルファイルは、アップロードの前にまとめて準備されます。アップロードした素材は、リンクを知っていればアクセスできることがあります。リモートの URL は、そのまま提供元に渡ります。素材の形式、合計の長さ、サイズの上限は、それでも適用されます。通常の参照を、開始フレーム、最後のフレーム、カメラのプリセットと組み合わせないでください。

#### クリップの中の人物や物を入れ替える（Seedance 2.5 と 2.6） {#swap-a-person-or-object-in-a-clip-seedance-25-and-26}

```json
{
  "prompt": "Replace the mug in @Video1 with the blue cup in @Image1. Keep the camera motion.",
  "reference_video_urls": ["desk.mp4"],
  "reference_image_urls": ["cup.png"],
  "resolution": "720p",
  "model_options": {"task": "editing", "return_last_frame": true}
}
```

`editing` は、元の画角と長さに従います。クリップの続きを作るには `extension`、見た目の手がかりにするには `reference`、どの作業にするかをモデルに任せるには `auto` を使います。通常の参照クリップは MP4 か MOV で、1 本あたり 1.8〜30.2 秒、200 MB まで、合計 30.2 秒までです。延長の元にするクリップが 1 本だけなら 120 秒まで使えますが、生成の手がかりになるのは最後の 30.2 秒だけです。入力の動画も出力の動画も、料金の計算に入ります。現在の上限と価格: [2.5](https://fal.ai/models/bytedance/seedance-2.5/reference-to-video/api)、[2.6](https://fal.ai/models/bytedance/seedance-2.6/reference-to-video/api)。

Seedance 2.5 の `draft` では、解像度を省略するか 480p を指定します。Seedance 2.6 は 720p、1080p、4k で動き、ドラフトはありません。指定どおりに実行できない設定（480p、45 秒、参照なしの seed）は、調整せずに拒否します。`aspect_ratio` には `auto` も指定できます。開始画像があれば、常にそれが画角を決めます。通常の参照クリップがあるときに比率を省略すると `auto` の意味になり、モデルが決めるので、クリップと一致しないことがあります。編集では長さを省略し、編集と延長のどちらでもアスペクト比を省略してください。`codec`、`output_format`、`bitrate_mode` でエンコードを選びます。得られる場合は、結果に `last_frame_url`、`draft_id`、`seed` が含まれます。

#### クリップを編集する、画風を変える、入れ替える（Muse Video 2） {#edit-restyle-or-swap-in-a-clip-muse-video-2}

```json
{
  "prompt": "Replace the person in @Video1 with the woman in @Image1, speaking with the voice in @Audio1. Keep the camera move.",
  "reference_video_urls": ["street.mp4"],
  "reference_image_urls": ["woman.png"],
  "reference_audio_urls": ["voice.mp3"],
  "duration": 8
}
```

編集したいクリップを先頭に置きます。`@Image1`、`@Video1`、`@Audio1` は、それぞれのリストの順に番号を振ったもので、2 本目以降のクリップは参照として働きます。作業を切り替える設定はありません。何を変えるかはプロンプトに書きます。物の入れ替え、人物の入れ替え、画風の編集のどれも、同じ呼び出しでできます。`reference_video_urls` に 1 つでも項目があれば、動画から動画を作るエンドポイントが選ばれます。クリップが無く画像か音声だけなら、参照から動画を作るエンドポイントが選ばれます。

- **長さ:** 4〜30 秒の整数です。省略すると、元のクリップの長さではなく 5 秒で生成されます。
- **画角:** `aspect_ratio` を省略すると、fal は開始画像か先頭のクリップに最も近い対応比率を使います。どちらも無ければ 16:9 です。
- **出力:** 常に 720p で、生成した音声が付きます。seed、ネガティブプロンプト、最後のフレーム、音声の切り替えはありません。Hermes は、これらの指定や範囲外の値を、調整せずに拒否します。
- **音声の参照:** それぞれ最初の 30 秒が使われます。
- **価格:** 出力 1 秒あたり $0.08 に、すべての入力クリップの 1 秒あたり $0.08 が加わります。[現在の上限と価格](https://fal.ai/models/meta/muse-video-2/video-to-video/api)。

Hermes はクリップの長さを測らないので、短すぎるクリップや長すぎるクリップは fal が報告します。

#### キャラクターを使い回し、カットを指示する（Kling O3） {#reuse-a-character-and-direct-the-shots-kling-o3}

```json
{
  "prompt": "",
  "reference_image_urls": ["front.png", "profile.png", "harbour.png"],
  "model_options": {
    "elements": [{"frontal_image": 0, "reference_images": [1]}],
    "multi_prompt": [
      {"prompt": "@Element1 steps onto the pier in @Image1", "duration": 3},
      {"prompt": "Close up as @Element1 looks up", "duration": 4}
    ]
  }
}
```

FAL を直接使う場合、まとめた素材が埋め込みの上限を超えると、キャラクターの元画像を必要な寸法より小さく縮めるのではなく、fal のストレージにアップロードします。アップロードを使えないプランでは、小さめのファイルか HTTPS のリンクを使ってください。

入力リストの番号は 0 から、プロンプトのタグは 1 から始まります。O3 で使われなかった画像は画風のリストになるので、上の `@Image1` は `harbour.png` を指します。キャラクターごとに、正面の画像と追加の画像 1〜3 枚、または動画の番号（`{"video": 0}`）を指定します。動画の要素は 1 つだけです。音声 ID は、FAL を直接使うアカウントに結び付いています。Kling 3.0 の Standard、Pro、4K では、要素を使うのに `image_url` が必要で、余った画風用の画像は受け付けません。Turbo のモデルはストーリーボードに対応しますが、要素には対応しません。Kling 4.5 Preview は開始フレームと最後のフレームに対応しますが、要素やカットのリストには対応しません。

#### キーフレームの時刻を決める（FLUX 3） {#time-keyframes-flux-3}

5 秒のクリップなら、`duration: 5`、`reference_image_urls: ["start.png", "middle.png", "end.png"]`、`model_options: {"frame_indices": [0, 60, 120]}` を指定します。位置は互いに異なり、`0` から `duration × 24` までの範囲に収まっていなければなりません。

## 元の動画と駆動用の音声 {#source-video-and-driving-audio}

既存のクリップには、`video_url` を `model_options: {"operation": "edit"}` か `{"operation": "extend"}` と一緒に使います。使える操作が 1 つだけなら、指定しなくてもそれが選ばれます。両方あるときは明示してください。Grok Imagine 1.5 だけは、これまでどおり編集が既定です。

| 操作 | ファミリー |
|---|---|
| 両方 | Grok Imagine と 1.5、FLUX 3、Happy Wan と Prime、LTX 2.3 (22B) |
| 編集 | Kling O3、Wan 2.7、Gemini Omni Flash、Happy Horse、Luma Ray 3.2 |
| 延長 | MiniMax H3 Max と Max Turbo、PixVerse v6、Veo 3.1（Veo のクリップのみ） |

Kling 3.0 Standard/Pro と 2.6 Pro で動きを移すには、動きのクリップを `video_url` に、被写体 1 つを `reference_image_urls` に入れ、`model_options: {"operation": "motion", "character_orientation": "video"}` を指定します。向きは、参照画像に合わせるなら `image`（10 秒まで）、クリップに合わせるなら `video`（30 秒まで）を選びます。

クリップの操作には、それぞれ独自の上限があります。たとえば Kling O3 の編集は、クリップのほかに参照画像を 4 枚まで受け付けます。Veo の延長は 7 秒ずつで、長さの引数は取りません。

| パラメータ | 働き |
|---|---|
| `video_url` | 編集または延長する元のクリップ（HTTPS の URL、ローカルファイルのパス、または以前の結果の `video`） |
| `source_request_id` | `video` を `video_url` として渡した、以前の結果の `request_id` |
| `audio_url` | 話すアバターを動かす音声。`image_url`（顔）と一緒に使います |

これらは、モデルごとに宣言して使えるようにするものです。`capabilities()` で仕様を宣言すると、ツールはそのモデルに限ってその入力を示します。

```python
"video_input": {"operation": "edit", "params": ["resolution"], "resolutions": ["auto", "480p", "720p"],
                "note": "edit a clip: pass `video_url` ..."},
"audio_input": {"operation": "avatar", "params": ["resolution", "duration", "seed"], "resolutions": ["480p", "720p"],
                "requires_image": True, "note": "talking avatar: ..."},
```

`params` には、その操作が従う省略可能な引数を並べます。範囲は `resolutions`、`min_duration` / `max_duration`、`default_resolution` で決まります。`agent.video_gen_provider.check_media_request(caps, args)` は、呼び出しをこの仕様に照らして判定します。空の素材や文字列でない素材、宣言していない参照・最後のフレーム・カメラワークとの混在、仕様に無い引数、範囲外の数値は拒否されます。`video_generate` は、何かを読み込んだりアップロードしたりする前にこれを実行します。直接の呼び出し元も同じように拒否されるように、`generate()` の中でも実行してください。`generate()` は、検証済みの `video_url` / `audio_url` / `source_request_id` / `resolution` / `duration` / `seed` を受け取り、文章から生成する経路の既定値は受け取りません。`video` を作ったジョブの ID を `extra` の `request_id` として返し、`duration_seconds` は長さが分かっている場合にだけ返してください。

ローカルの動画と音声のパスは、パスのまま `generate()` に届きます。`tools.fal_media_inputs.prepare_media_input(value, kind=..., managed=..., task_id=...)` でアップロードしてください。1 つのジョブに複数の種類が混ざるときは `prepare_media_batch([(value, kind), ...], ...)` を使います（最初のアップロードの前に、すべての入力を検証します）。どちらも安全確認つきで読み取り、エージェントのサンドボックスがあればその中で読んだうえで、FAL のストレージか Nous が管理するアップロード経路に送ります。

## モデルファミリーとエンドポイントの振り分け（FAL のやり方） {#model-families-and-endpoint-routing-the-fal-pattern}

FAL のように、1 つの「モデル」に複数のエンドポイントがあるバックエンド、つまりどのファミリー（Veo 3.1、Pixverse v6、Kling O3）にも `/text-to-video` と `/image-to-video` の両方の URL があるような場合は、**ファミリー**ごとにカタログの項目を 1 つ用意します。`generate()` は、`image_url` が渡されたかどうかで使うエンドポイントを選びます。

```python
FAMILIES = {
    "veo3.1": {
        "text_endpoint": "fal-ai/veo3.1",
        "image_endpoint": "fal-ai/veo3.1/image-to-video",
        # ... family-specific capability flags ...
    },
}

def generate(self, prompt, *, image_url=None, model=None, **kwargs):
    family_id, family = _resolve_family(model)
    endpoint = family["image_endpoint"] if image_url else family["text_endpoint"]
    # ... build payload from family's declared capability flags, call endpoint ...
```

利用者は `hermes tools` で `veo3.1` を一度選ぶだけです。エージェントはエンドポイントを気にすることなく、`image_url` を渡すか渡さないかだけを決めます。

## どれが優先されるか {#selection-precedence}

ツールは、`config.yaml` の `video_gen.model` が空でなければそれを使い、そうでなければ有効なプロバイダに `default_model()` を問い合わせます。エージェントのツール呼び出しに `model` が書かれていても無視されるので、LLM が自分の判断でバックエンドや課金の区分を切り替えることはできません。

FAL では、ツールに `video_gen.model` が無いとき、`default_model()` が次の中から最初の空でない指定を採用します。

1. 環境変数 `FAL_VIDEO_MODEL`
2. `config.yaml` の `video_gen.fal.model`
3. 組み込みの既定のファミリー

FAL のプロバイダは、同じ指定元をどこでも同じ順位で扱います。明示した `generate(model=...)`、`video_gen.model`、`FAL_VIDEO_MODEL`、`video_gen.fal.model` の順です。そのため、実行の振り分け、ツールのスキーマ、`capabilities()` は、常に同じファミリーを示します。指定が解決されるのは、次のどれかに当てはまる場合だけで、この順に試します。

1. ファミリー ID（`seedance-2.0-mini`）
2. 宣言済みのエンドポイント（`bytedance/seedance-2.0/mini/text-to-video`）
3. `<vendor>/<family ID>`（`lightricks/ltx-2.5`。LTX 2.5 Pro も同じパスを使っていますが、これで解決します）
4. 末尾のモダリティを除いたエンドポイントの幹（`bytedance/seedance-2.0/mini`）。ちょうど 1 つのファミリーが持つ場合だけです。2 つの区分が共有する幹（`fal-ai/wan/v2.2-a14b`）は拒否されます

末尾のスラッシュは無視されます。`bytedance/seedance-2.0/mni/text-to-video` のようにつづりを間違えたパスは、不明なものとして扱います。中に含まれるファミリー名で一致させることはありません。空でない不明な指定には、ジョブを送らずに `invalid_model` を返し、指定された値と既知のファミリーを示します。別のファミリーに流れることは決してありません。次の指定元や既定値を使うのは、指定が空か、存在しない場合だけです。

## 返す形 {#response-shape}

`success_response()` と `error_response()` が、どのバックエンドでも共通の辞書の形を作ります。自分で辞書を組み立てず、この 2 つを使ってください。

成功時のキーは `success`、`video`（URL か絶対パス）、`model`、`prompt`、`modality`（`"text"` か `"image"`）、`aspect_ratio`、`duration`、`provider`、それに `extra` です。

エラー時のキーは `success`、`video`（None）、`error`、`error_type`、`model`、`prompt`、`aspect_ratio`、`provider` です。

## 生成物の置き場所 {#where-to-save-artifacts}

バックエンドが base64 を返す場合は、`save_b64_video()` で `$HERMES_HOME/cache/videos/` の下に書き出します。あとから HTTP で取得した生のバイト列なら `save_bytes_video()` を使います。それ以外は上流の URL をそのまま返してかまいません。リモートの URL は、受け渡しのときにゲートウェイが解決します。

## テスト {#testing}

`tests/plugins/video_gen/test_<name>_plugin.py` に軽い動作確認のテストを置きます。xAI と FAL のテストがお手本です。登録し、カタログを確かめ、`image_url` ありとなしの両方で振り分けを動かし、認証情報がないときにきちんとエラーを返すことを確認します。
