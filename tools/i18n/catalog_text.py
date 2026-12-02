# Traduções dos ajustes nativos e do WinUtil (o Win11Debloat já vem traduzido pelo próprio projeto).
# uid: { lang: [nome, descrição] }
T = {}
def add(uid, **kw): T[uid] = kw

# ---------------- nativos (pt vem de defs.js) ----------------
add('n:adid',
 en=['Disable advertising ID', 'Apps no longer receive your ID for personalized ads.'],
 es=['Desactivar el ID de publicidad', 'Las apps dejan de recibir tu ID para anuncios personalizados.'],
 ja=['広告 ID を無効化', 'アプリがパーソナライズ広告用の ID を受け取らなくなります。'],
 ru=['Отключить рекламный ID', 'Приложения больше не получают ваш ID для персональной рекламы.'],
 ko=['광고 ID 사용 안 함', '앱이 맞춤 광고용 ID를 더 이상 받지 않습니다.'])
add('n:activity',
 en=['Disable activity history', 'Stops recording and uploading what you open.'],
 es=['Desactivar el historial de actividad', 'Deja de registrar y enviar lo que abres.'],
 ja=['アクティビティ履歴を無効化', '開いたものの記録と送信を停止します。'],
 ru=['Отключить журнал действий', 'Windows перестаёт записывать и отправлять то, что вы открываете.'],
 ko=['활동 기록 사용 안 함', '열어 본 항목의 기록과 전송을 중지합니다.'])
add('n:bing',
 en=['Remove Bing from Start search', 'Start menu search stays local (and faster).'],
 es=['Quitar Bing de la búsqueda de Inicio', 'La búsqueda del menú Inicio queda solo local (y más rápida).'],
 ja=['スタート検索から Bing を削除', 'スタートメニューの検索がローカルのみ（高速）になります。'],
 ru=['Убрать Bing из поиска «Пуск»', 'Поиск в меню «Пуск» остаётся локальным (и быстрее).'],
 ko=['시작 검색에서 Bing 제거', '시작 메뉴 검색이 로컬로만 동작합니다(더 빠름).'])
add('n:suggest',
 en=['No tips, suggestions or silently installed apps', 'Removes "suggestions" from Start, the lock screen and Settings.'],
 es=['Sin consejos, sugerencias ni apps instaladas solas', 'Quita las "sugerencias" de Inicio, la pantalla de bloqueo y Configuración.'],
 ja=['ヒント・おすすめ・自動インストールなし', 'スタート、ロック画面、設定から「おすすめ」を削除します。'],
 ru=['Без советов, рекомендаций и тихой установки приложений', 'Убирает «рекомендации» из «Пуска», экрана блокировки и Параметров.'],
 ko=['팁·제안·자동 설치 앱 없음', '시작, 잠금 화면, 설정에서 "제안"을 제거합니다.'])
add('n:tailored',
 en=['No tailored experiences', 'Microsoft stops using your diagnostics for tips and ads.'],
 es=['Sin experiencias personalizadas', 'Microsoft deja de usar tus diagnósticos para consejos y anuncios.'],
 ja=['カスタマイズされたエクスペリエンスなし', 'Microsoft が診断データをヒントや広告に使わなくなります。'],
 ru=['Без персонализированных возможностей', 'Microsoft не использует вашу диагностику для советов и рекламы.'],
 ko=['맞춤형 환경 사용 안 함', 'Microsoft가 진단 데이터를 팁과 광고에 사용하지 않습니다.'])
add('n:feedback',
 en=['No feedback requests', 'Windows stops asking for your opinion.'],
 es=['Sin solicitudes de opinión', 'Windows deja de pedir tu opinión.'],
 ja=['フィードバック要求なし', 'Windows が意見を求めなくなります。'],
 ru=['Без запросов отзывов', 'Windows перестаёт спрашивать ваше мнение.'],
 ko=['피드백 요청 없음', 'Windows가 의견을 묻지 않습니다.'])
add('n:copilot',
 en=['Disable Copilot', 'Policy that turns off Windows Copilot.'],
 es=['Desactivar Copilot', 'Directiva que apaga Copilot de Windows.'],
 ja=['Copilot を無効化', 'Windows Copilot をオフにするポリシーです。'],
 ru=['Отключить Copilot', 'Политика, отключающая Copilot в Windows.'],
 ko=['Copilot 사용 안 함', 'Windows Copilot을 끄는 정책입니다.'])
add('n:widgets',
 en=['Disable Widgets / News', 'Removes the news and weather panel (saves RAM).'],
 es=['Desactivar Widgets / Noticias', 'Quita el panel de noticias y clima (ahorra RAM).'],
 ja=['ウィジェット / ニュースを無効化', 'ニュースと天気のパネルを削除します（RAM 節約）。'],
 ru=['Отключить виджеты / новости', 'Убирает панель новостей и погоды (экономит ОЗУ).'],
 ko=['위젯 / 뉴스 사용 안 함', '뉴스·날씨 패널을 제거합니다(RAM 절약).'])
add('n:recall',
 en=['Disable Recall / snapshots', 'Stops Windows from taking automatic screen captures (Copilot+ PCs).'],
 es=['Desactivar Recall / instantáneas', 'Impide que Windows capture la pantalla automáticamente (PC Copilot+).'],
 ja=['Recall / スナップショットを無効化', 'Windows による自動スクリーンキャプチャを止めます（Copilot+ PC）。'],
 ru=['Отключить Recall / снимки', 'Windows не делает автоматические снимки экрана (ПК Copilot+).'],
 ko=['Recall / 스냅샷 사용 안 함', 'Windows의 자동 화면 캡처를 막습니다(Copilot+ PC).'])
add('n:cortana',
 en=['No Cortana consent', 'CortanaConsent=0 — search stops sending what you type.'],
 es=['Sin consentimiento de Cortana', 'CortanaConsent=0: la búsqueda deja de enviar lo que escribes.'],
 ja=['Cortana の同意なし', 'CortanaConsent=0 — 入力内容を検索が送信しなくなります。'],
 ru=['Без согласия Cortana', 'CortanaConsent=0 — поиск не отправляет то, что вы вводите.'],
 ko=['Cortana 동의 없음', 'CortanaConsent=0 — 검색이 입력 내용을 보내지 않습니다.'])
add('n:doP2P',
 en=['Delivery Optimization without P2P', 'Windows stops uploading updates to other PCs over the internet (saves upload).'],
 es=['Optimización de distribución sin P2P', 'Windows deja de enviar actualizaciones a otros PC por internet (ahorra subida).'],
 ja=['配信の最適化で P2P を使わない', 'インターネット経由で他の PC に更新を送らなくなります（アップロード節約）。'],
 ru=['Оптимизация доставки без P2P', 'Windows не раздаёт обновления другим ПК через интернет (экономит отдачу).'],
 ko=['전송 최적화 P2P 끄기', 'Windows가 인터넷으로 다른 PC에 업데이트를 보내지 않습니다(업로드 절약).'])
add('n:visualfx',
 en=['Visual effects for performance', 'Turns off animations and shadows (keeps smooth fonts). Sign out for full effect.'],
 es=['Efectos visuales para rendimiento', 'Apaga animaciones y sombras (mantiene fuentes suaves). Cierra sesión para el efecto completo.'],
 ja=['パフォーマンス優先の視覚効果', 'アニメーションと影をオフ（フォントのスムージングは維持）。完全反映にはサインアウト。'],
 ru=['Визуальные эффекты для быстродействия', 'Отключает анимации и тени (сглаживание шрифтов остаётся). Перезайдите для полного эффекта.'],
 ko=['성능 우선 시각 효과', '애니메이션과 그림자를 끕니다(글꼴 다듬기는 유지). 완전 적용은 로그아웃 후.'])
add('n:menudelay',
 en=['Instant menus', 'MenuShowDelay from 400 ms to 0.'],
 es=['Menús instantáneos', 'MenuShowDelay de 400 ms a 0.'],
 ja=['メニューを即表示', 'MenuShowDelay を 400 ms から 0 に。'],
 ru=['Мгновенные меню', 'MenuShowDelay с 400 мс до 0.'],
 ko=['메뉴 즉시 표시', 'MenuShowDelay를 400ms에서 0으로.'])
add('n:startupdelay',
 en=['No startup delay', 'Startup apps open without the default delay.'],
 es=['Sin retraso de inicio', 'Las apps de inicio abren sin el retraso predeterminado.'],
 ja=['起動遅延なし', 'スタートアップアプリが既定の遅延なしで開きます。'],
 ru=['Без задержки автозагрузки', 'Программы автозагрузки запускаются без стандартной задержки.'],
 ko=['시작 지연 없음', '시작 앱이 기본 지연 없이 열립니다.'])
add('n:gamemode',
 en=['Game Mode on', 'Windows prioritizes the running game.'],
 es=['Modo de juego activado', 'Windows prioriza el juego en ejecución.'],
 ja=['ゲームモードをオン', '実行中のゲームを Windows が優先します。'],
 ru=['Игровой режим включён', 'Windows отдаёт приоритет запущенной игре.'],
 ko=['게임 모드 켜기', 'Windows가 실행 중인 게임을 우선합니다.'])
add('n:gamedvr',
 en=['Turn off background recording (Game DVR)', 'Stops recording games in the background.'],
 es=['Apagar la grabación en segundo plano (Game DVR)', 'Deja de grabar los juegos en segundo plano.'],
 ja=['バックグラウンド録画をオフ（Game DVR）', 'ゲームのバックグラウンド録画を止めます。'],
 ru=['Отключить фоновую запись (Game DVR)', 'Игры больше не записываются в фоне.'],
 ko=['백그라운드 녹화 끄기(Game DVR)', '게임을 백그라운드에서 녹화하지 않습니다.'])
add('n:bgapps',
 en=['Block Store apps in the background', 'UWP apps no longer run hidden (their notifications may be delayed).'],
 es=['Bloquear apps de la Store en segundo plano', 'Las apps UWP ya no se ejecutan ocultas (sus notificaciones pueden retrasarse).'],
 ja=['ストアアプリのバックグラウンド実行をブロック', 'UWP アプリが隠れて動かなくなります（通知が遅れる場合あり）。'],
 ru=['Запретить фоновые приложения Store', 'UWP-приложения не работают скрыто (их уведомления могут запаздывать).'],
 ko=['스토어 앱 백그라운드 차단', 'UWP 앱이 숨어서 실행되지 않습니다(알림이 늦을 수 있음).'])
add('n:hags',
 en=['Hardware-accelerated GPU scheduling', 'Lowers latency on compatible GPUs. Restart required.'],
 es=['Programación de GPU acelerada por hardware', 'Reduce la latencia en GPU compatibles. Requiere reiniciar.'],
 ja=['ハードウェア アクセラレータによる GPU スケジューリング', '対応 GPU で遅延を減らします。再起動が必要。'],
 ru=['Аппаратное планирование GPU', 'Снижает задержку на совместимых видеокартах. Нужна перезагрузка.'],
 ko=['하드웨어 가속 GPU 예약', '호환 GPU에서 지연을 줄입니다. 재시작 필요.'])
add('n:mouseacc',
 en=['Turn off mouse acceleration', '"Enhance pointer precision" off — consistent aim in games.'],
 es=['Apagar la aceleración del ratón', '"Mejorar la precisión del puntero" desactivado: puntería constante en juegos.'],
 ja=['マウス加速をオフ', '「ポインターの精度を高める」をオフ — ゲームで安定したエイム。'],
 ru=['Отключить ускорение мыши', '«Повышенная точность указателя» выключена — стабильное прицеливание.'],
 ko=['마우스 가속 끄기', '"포인터 정확도 향상" 끔 — 게임에서 일정한 조준.'])
add('n:netthrottle',
 en=['No multimedia network throttling', 'NetworkThrottlingIndex off and more CPU for games/audio.'],
 es=['Sin limitación de red multimedia', 'NetworkThrottlingIndex desactivado y más CPU para juegos/audio.'],
 ja=['マルチメディアのネットワーク制限なし', 'NetworkThrottlingIndex をオフにし、ゲーム/音声に CPU を多く割り当て。'],
 ru=['Без ограничения сети для мультимедиа', 'NetworkThrottlingIndex выключен, больше CPU для игр и звука.'],
 ko=['멀티미디어 네트워크 제한 없음', 'NetworkThrottlingIndex를 끄고 게임/오디오에 CPU를 더 배분.'])
add('n:edgeboost',
 en=['Edge without "startup boost" and not running hidden', 'Edge stops staying preloaded in RAM and in the background after closing.'],
 es=['Edge sin "aumento de inicio" y sin ejecutarse oculto', 'Edge deja de quedar precargado en RAM y en segundo plano tras cerrarlo.'],
 ja=['Edge の「スタートアップ ブースト」と隠れ実行をオフ', '閉じた後も Edge が RAM やバックグラウンドに残らなくなります。'],
 ru=['Edge без «ускорения запуска» и скрытой работы', 'Edge больше не висит в ОЗУ и в фоне после закрытия.'],
 ko=['Edge "시작 부스트"·숨은 실행 끄기', '닫은 뒤에도 Edge가 RAM과 백그라운드에 남지 않습니다.'])
add('n:restartapps',
 en=["Don't reopen apps at sign-in", '"Restart apps" off — lighter boot.'],
 es=['No reabrir apps al iniciar sesión', '"Reiniciar aplicaciones" desactivado: arranque más ligero.'],
 ja=['サインイン時にアプリを再起動しない', '「アプリを再起動する」をオフ — 起動が軽くなります。'],
 ru=['Не открывать приложения при входе', '«Перезапуск приложений» выключен — загрузка легче.'],
 ko=['로그인 시 앱 다시 열지 않기', '"앱 다시 시작" 끔 — 부팅이 가벼워집니다.'])
add('n:storagesense',
 en=['Storage Sense on', 'Windows cleans temporary files and old Recycle Bin items by itself from time to time.'],
 es=['Sensor de almacenamiento activado', 'Windows limpia temporales y la Papelera antigua por sí solo de vez en cuando.'],
 ja=['ストレージ センサーをオン', 'Windows が一時ファイルや古いごみ箱を定期的に自動削除します。'],
 ru=['Контроль памяти включён', 'Windows сам время от времени чистит временные файлы и старую Корзину.'],
 ko=['저장소 센스 켜기', 'Windows가 임시 파일과 오래된 휴지통을 주기적으로 자동 정리합니다.'])
add('n:prioritysep',
 en=['Priority for the foreground program', 'Win32PrioritySeparation=0x26: short quantum and boost for the active window (games respond better).'],
 es=['Prioridad para el programa en primer plano', 'Win32PrioritySeparation=0x26: quantum corto e impulso para la ventana activa (los juegos responden mejor).'],
 ja=['前面プログラムを優先', 'Win32PrioritySeparation=0x26：アクティブウィンドウに短いクォンタムとブースト（ゲームの応答向上）。'],
 ru=['Приоритет активной программы', 'Win32PrioritySeparation=0x26: короткий квант и буст для активного окна (игры отзывчивее).'],
 ko=['포그라운드 프로그램 우선', 'Win32PrioritySeparation=0x26: 활성 창에 짧은 퀀텀과 부스트(게임 반응 향상).'])
add('n:powerthrottle',
 en=['Turn off Power Throttling', 'Windows stops "strangling" background apps. Uses more battery on laptops.'],
 es=['Desactivar Power Throttling', 'Windows deja de "estrangular" las apps en segundo plano. En portátiles gasta más batería.'],
 ja=['電力調整（Power Throttling）をオフ', 'バックグラウンドアプリの抑制を止めます。ノートPCではバッテリー消費増。'],
 ru=['Отключить Power Throttling', 'Windows перестаёт «душить» фоновые приложения. На ноутбуке тратит больше батареи.'],
 ko=['전원 조절(Power Throttling) 끄기', '백그라운드 앱 억제를 멈춥니다. 노트북은 배터리 소모 증가.'])
add('n:perfepp',
 en=['CPU at maximum performance (EPP = 0)', 'Processor energy preference at maximum while plugged in. The previous value is saved and restored when turned off.'],
 es=['CPU al máximo rendimiento (EPP = 0)', 'Preferencia energética del procesador al máximo con corriente. El valor anterior se guarda y se restaura al desactivar.'],
 ja=['CPU を最大パフォーマンスに（EPP = 0）', 'AC 電源時のプロセッサー省電力設定を最大に。以前の値は保存され、オフで復元。'],
 ru=['CPU на максимальной производительности (EPP = 0)', 'Энергопредпочтение процессора на максимум при питании от сети. Прежнее значение сохраняется и возвращается.'],
 ko=['CPU 최대 성능(EPP = 0)', '전원 연결 시 프로세서 에너지 기본 설정을 최대로. 이전 값은 저장 후 끌 때 복원.'])
add('n:memcompress',
 en=['Turn off memory compression', 'Saves CPU, but with 8 GB of RAM or less the PC uses the disk more and can get WORSE. Restart required.'],
 es=['Desactivar la compresión de memoria', 'Ahorra CPU, pero con 8 GB de RAM o menos el PC usa más el disco y puede EMPEORAR. Requiere reiniciar.'],
 ja=['メモリ圧縮をオフ', 'CPU を節約しますが、RAM 8 GB 以下ではディスク使用が増え悪化することも。再起動が必要。'],
 ru=['Отключить сжатие памяти', 'Экономит CPU, но при 8 ГБ ОЗУ и меньше ПК чаще лезет на диск и может стать ХУЖЕ. Нужна перезагрузка.'],
 ko=['메모리 압축 끄기', 'CPU를 아끼지만 RAM 8GB 이하에서는 디스크 사용이 늘어 오히려 느려질 수 있음. 재시작 필요.'])
add('n:gamedvrpolicy',
 en=['Game DVR off by policy', 'AllowGameDVR=0 — keeps background recording from coming back by itself.'],
 es=['Game DVR desactivado por directiva', 'AllowGameDVR=0: evita que la grabación en segundo plano vuelva sola.'],
 ja=['ポリシーで Game DVR をオフ', 'AllowGameDVR=0 — バックグラウンド録画が勝手に戻らないようにします。'],
 ru=['Game DVR выключен политикой', 'AllowGameDVR=0 — фоновая запись не включится сама снова.'],
 ko=['정책으로 Game DVR 끄기', 'AllowGameDVR=0 — 백그라운드 녹화가 저절로 다시 켜지지 않게 합니다.'])
add('n:gamestask',
 en=['Multimedia priority for games', 'Multimedia scheduler "Games" task: GPU priority 8, CPU 6, High category.'],
 es=['Prioridad multimedia para juegos', 'Tarea "Games" del programador multimedia: prioridad de GPU 8, CPU 6, categoría Alta.'],
 ja=['ゲームのマルチメディア優先度', 'マルチメディアスケジューラの「Games」タスク：GPU 優先度 8、CPU 6、カテゴリ High。'],
 ru=['Мультимедийный приоритет для игр', 'Задача «Games» планировщика мультимедиа: приоритет GPU 8, CPU 6, категория High.'],
 ko=['게임 멀티미디어 우선순위', '멀티미디어 스케줄러 "Games" 작업: GPU 우선순위 8, CPU 6, 범주 High.'])
add('n:hibernate',
 en=['Disable hibernation', 'Deletes hiberfil.sys (frees GBs). Also turns off Fast Startup.'],
 es=['Desactivar la hibernación', 'Borra hiberfil.sys (libera GB). También desactiva el Inicio rápido.'],
 ja=['休止状態を無効化', 'hiberfil.sys を削除（数 GB 解放）。高速スタートアップもオフになります。'],
 ru=['Отключить гибернацию', 'Удаляет hiberfil.sys (освобождает ГБ). Также отключает быстрый запуск.'],
 ko=['최대 절전 모드 끄기', 'hiberfil.sys 삭제(수 GB 확보). 빠른 시작도 꺼집니다.'])

# ---------------- WinUtil (en vem do próprio WinUtil) ----------------
add('w:WPFTweaksTelemetry',
 pt=['Telemetria — desativar (completo)', 'Desliga a telemetria da Microsoft: políticas, serviços de diagnóstico e tarefas agendadas. Mais completo que a política simples.'],
 es=['Telemetría — desactivar (completo)', 'Apaga la telemetría de Microsoft: directivas, servicios de diagnóstico y tareas programadas.'],
 ja=['テレメトリ — 無効化（完全）', 'Microsoft のテレメトリをポリシー・診断サービス・タスクごと停止します。'],
 ru=['Телеметрия — отключить (полностью)', 'Отключает телеметрию Microsoft: политики, службы диагностики и задачи планировщика.'],
 ko=['원격 분석 — 끄기(전체)', 'Microsoft 원격 분석을 정책·진단 서비스·예약 작업까지 끕니다.'])
add('w:WPFTweaksConsumerFeatures',
 pt=['Recursos de consumidor — desativar', 'Impede apps promovidos de serem instalados sozinhos e reduz sugestões da Microsoft Store.'],
 es=['Funciones de consumidor — desactivar', 'Evita que se instalen apps promocionadas solas y reduce sugerencias de la Microsoft Store.'],
 ja=['コンシューマー機能 — 無効化', 'おすすめアプリの自動インストールを防ぎ、ストアの提案を減らします。'],
 ru=['Потребительские функции — отключить', 'Не даёт рекламируемым приложениям ставиться самим и сокращает рекомендации Store.'],
 ko=['소비자 기능 — 끄기', '홍보 앱의 자동 설치를 막고 스토어 추천을 줄입니다.'])
add('w:WPFTweaksDisableStoreSearch',
 pt=['Resultados da Store na busca — desativar', 'Não mostra apps recomendados da Microsoft Store ao procurar apps no Iniciar.'],
 es=['Resultados de la Store en la búsqueda — desactivar', 'No muestra apps recomendadas de la Store al buscar en Inicio.'],
 ja=['検索のストアおすすめ — 無効化', 'スタートでアプリを検索してもストアのおすすめを表示しません。'],
 ru=['Результаты Store в поиске — отключить', 'Поиск в «Пуске» не показывает рекомендуемые приложения Store.'],
 ko=['검색의 스토어 추천 — 끄기', '시작 메뉴 검색에 스토어 추천 앱을 표시하지 않습니다.'])
add('w:WPFTweaksEdgeDebloat',
 pt=['Microsoft Edge — debloat', 'Desliga telemetria, pop-ups, compras, barra lateral e outras chatices do Edge.'],
 es=['Microsoft Edge — debloat', 'Apaga telemetría, ventanas emergentes, compras, barra lateral y otras molestias de Edge.'],
 ja=['Microsoft Edge — デブロート', 'Edge のテレメトリ・ポップアップ・ショッピング・サイドバーなどを停止。'],
 ru=['Microsoft Edge — очистка', 'Отключает телеметрию, всплывающие окна, покупки, боковую панель и прочее в Edge.'],
 ko=['Microsoft Edge — 군더더기 제거', 'Edge의 원격 분석, 팝업, 쇼핑, 사이드바 등 성가신 기능을 끕니다.'])
add('w:WPFTweaksWindowsAI',
 pt=['IA do Windows — desativar e remover', 'Remove pacotes e desliga todos os recursos de IA (Copilot, Recall...). NÃO tem desfazer automático.'],
 es=['IA de Windows — desactivar y quitar', 'Quita paquetes y apaga todas las funciones de IA (Copilot, Recall...). NO tiene deshacer automático.'],
 ja=['Windows AI — 無効化と削除', 'AI 機能（Copilot、Recall など）のパッケージを削除して停止。自動の元に戻しはありません。'],
 ru=['ИИ Windows — отключить и удалить', 'Удаляет пакеты и отключает все функции ИИ (Copilot, Recall...). Автоматической отмены НЕТ.'],
 ko=['Windows AI — 끄기 및 제거', 'AI 기능(Copilot, Recall 등) 패키지를 제거하고 끕니다. 자동 되돌리기 없음.'])
add('w:WPFTweaksSvcHostSplitting',
 pt=['Divisão do svchost.exe — desativar', 'Agrupa os serviços em menos processos svchost.exe (dezenas a menos no Gerenciador). Para PCs com até 12 GB de RAM. Pode atrapalhar serviços Xbox. Reinicie depois.'],
 es=['División de svchost.exe — desactivar', 'Agrupa los servicios en menos procesos svchost.exe. Para PC con hasta 12 GB de RAM. Puede afectar a servicios de Xbox. Reinicia después.'],
 ja=['svchost.exe の分割 — 無効化', 'サービスを少ない svchost.exe にまとめます（RAM 12 GB 以下向け）。Xbox サービスに影響する場合あり。再起動が必要。'],
 ru=['Разделение svchost.exe — отключить', 'Объединяет службы в меньшее число процессов svchost.exe. Для ПК до 12 ГБ ОЗУ. Может мешать службам Xbox. Перезагрузитесь.'],
 ko=['svchost.exe 분할 — 끄기', '서비스를 더 적은 svchost.exe 프로세스로 묶습니다(RAM 12GB 이하용). Xbox 서비스에 영향 가능. 재시작 필요.'])
add('w:WPFTweaksServices',
 pt=['Serviços — colocar em Manual (pacote WinUtil)', 'Coloca um conjunto de serviços em início Manual: eles só abrem quando algo precisa.'],
 es=['Servicios — poner en Manual (paquete WinUtil)', 'Pone un conjunto de servicios en inicio Manual: solo arrancan cuando algo los necesita.'],
 ja=['サービス — 手動に設定（WinUtil パック）', '一部のサービスを手動起動にし、必要なときだけ起動させます。'],
 ru=['Службы — вручную (набор WinUtil)', 'Переводит набор служб на ручной запуск: они стартуют только по необходимости.'],
 ko=['서비스 — 수동으로(WinUtil 묶음)', '일부 서비스를 수동 시작으로 바꿔 필요할 때만 실행되게 합니다.'])
add('w:WPFTweaksWPBT',
 pt=['WPBT (tabela binária da plataforma) — desativar', 'Impede que o fabricante do PC rode programas no boot ou force instalações sem seu consentimento.'],
 es=['WPBT — desactivar', 'Impide que el fabricante del PC ejecute programas al arrancar o fuerce instalaciones sin tu consentimiento.'],
 ja=['WPBT — 無効化', 'PC メーカーが起動時にプログラムを実行したり無断でインストールするのを防ぎます。'],
 ru=['WPBT — отключить', 'Производитель ПК не сможет запускать программы при загрузке и ставить ПО без согласия.'],
 ko=['WPBT — 끄기', 'PC 제조사가 부팅 시 프로그램을 실행하거나 동의 없이 설치하는 것을 막습니다.'])
add('w:WPFTweaksIPv46',
 pt=['IPv6 — preferir IPv4', 'Usa IPv4 primeiro. Pode reduzir latência em redes onde o IPv6 não está configurado.'],
 es=['IPv6 — preferir IPv4', 'Usa IPv4 primero. Puede reducir la latencia en redes sin IPv6 configurado.'],
 ja=['IPv6 — IPv4 を優先', 'IPv4 を優先します。IPv6 未設定のネットワークで遅延が減る場合があります。'],
 ru=['IPv6 — предпочитать IPv4', 'Сначала IPv4. Может снизить задержку в сетях без настроенного IPv6.'],
 ko=['IPv6 — IPv4 우선', 'IPv4를 먼저 사용합니다. IPv6가 설정되지 않은 네트워크에서 지연이 줄 수 있음.'])
add('w:WPFTweaksTeredo',
 pt=['Teredo — desativar', 'Túnel IPv6 que pode aumentar a latência — mas alguns jogos (Xbox) precisam dele.'],
 es=['Teredo — desactivar', 'Túnel IPv6 que puede aumentar la latencia, pero algunos juegos (Xbox) lo necesitan.'],
 ja=['Teredo — 無効化', '遅延の原因になる IPv6 トンネル。ただし一部のゲーム（Xbox）は必要です。'],
 ru=['Teredo — отключить', 'IPv6-туннель, который может повышать задержку, но некоторым играм (Xbox) он нужен.'],
 ko=['Teredo — 끄기', '지연을 늘릴 수 있는 IPv6 터널. 일부 게임(Xbox)에는 필요합니다.'])
add('w:WPFTweaksDisableIPv6',
 pt=['IPv6 — desativar', 'Desliga o IPv6 por completo. Algumas redes e apps modernos esperam IPv6.'],
 es=['IPv6 — desactivar', 'Apaga IPv6 por completo. Algunas redes y apps modernas lo esperan.'],
 ja=['IPv6 — 無効化', 'IPv6 を完全にオフ。最近のネットワークやアプリは IPv6 を前提にすることも。'],
 ru=['IPv6 — отключить', 'Полностью отключает IPv6. Некоторые сети и приложения рассчитывают на него.'],
 ko=['IPv6 — 끄기', 'IPv6를 완전히 끕니다. 일부 네트워크·앱은 IPv6를 기대합니다.'])
add('w:WPFTweaksReservedStorage',
 pt=['Armazenamento reservado — desativar', 'Libera os 7–10 GB que o Windows segura para atualizações. Só para discos pequenos; reative antes de grandes atualizações.'],
 es=['Almacenamiento reservado — desactivar', 'Libera los 7–10 GB que Windows reserva para actualizaciones. Solo para discos pequeños; reactívalo antes de grandes actualizaciones.'],
 ja=['予約済み記憶域 — 無効化', '更新用に確保された 7〜10 GB を解放。小容量ディスク向け。大型更新の前に再有効化を。'],
 ru=['Зарезервированное хранилище — отключить', 'Освобождает 7–10 ГБ, которые Windows держит под обновления. Только для маленьких дисков; включите перед крупными обновлениями.'],
 ko=['예약된 저장소 — 끄기', '업데이트용으로 잡아 둔 7~10GB를 확보. 작은 디스크용. 대규모 업데이트 전 다시 켜기.'])
add('w:WPFTweaksRemoveOneDrive',
 pt=['Microsoft OneDrive — remover', 'Desinstala o OneDrive com o desinstalador dele, protegendo seus arquivos locais. Arquivos só na nuvem não são baixados.'],
 es=['Microsoft OneDrive — quitar', 'Desinstala OneDrive con su propio desinstalador, protegiendo tus archivos locales.'],
 ja=['Microsoft OneDrive — 削除', 'OneDrive 自身のアンインストーラーで削除し、ローカルファイルは保護します。'],
 ru=['Microsoft OneDrive — удалить', 'Удаляет OneDrive его же деинсталлятором, сохраняя локальные файлы.'],
 ko=['Microsoft OneDrive — 제거', 'OneDrive 자체 제거 프로그램으로 삭제하며 로컬 파일은 보호합니다.'])
add('w:WPFTweaksRazerBlock',
 pt=['Instalação automática da Razer — bloquear', 'Bloqueia TODOS os softwares Razer de se instalarem sozinhos. O hardware funciona sem eles.'],
 es=['Instalación automática de Razer — bloquear', 'Bloquea TODO el software de Razer que se instala solo. El hardware funciona sin él.'],
 ja=['Razer の自動インストール — ブロック', 'Razer ソフトの自動インストールをすべて阻止。ハードはソフトなしで動きます。'],
 ru=['Автоустановка Razer — блокировать', 'Блокирует ВСЁ ПО Razer, ставящееся само. Устройства работают и без него.'],
 ko=['Razer 자동 설치 — 차단', 'Razer 소프트웨어 자동 설치를 모두 막습니다. 장치는 없이도 작동합니다.'])
add('w:WPFTweaksLogiBlock',
 pt=['Logitech Download Assistant — bloquear', 'Impede que o Windows Update reinstale o assistente da Logitech junto com os drivers.'],
 es=['Logitech Download Assistant — bloquear', 'Impide que Windows Update reinstale el asistente de Logitech con los drivers.'],
 ja=['Logitech Download Assistant — ブロック', 'Windows Update がドライバーと一緒に再インストールするのを防ぎます。'],
 ru=['Logitech Download Assistant — блокировать', 'Windows Update больше не ставит помощник Logitech вместе с драйверами.'],
 ko=['Logitech Download Assistant — 차단', 'Windows Update가 드라이버와 함께 다시 설치하지 못하게 합니다.'])
add('w:WPFTweaksDisableExplorerAutoDiscovery',
 pt=['Descoberta automática de pastas — desativar', 'O Explorador para de adivinhar o tipo de cada pasta (navegação mais rápida). Desliga o agrupamento automático.'],
 es=['Descubrimiento automático de carpetas — desactivar', 'El Explorador deja de adivinar el tipo de cada carpeta (navegación más rápida). Desactiva la agrupación.'],
 ja=['フォルダーの自動判別 — 無効化', 'エクスプローラーがフォルダー種別を推測しなくなり高速化。グループ化もオフ。'],
 ru=['Автоопределение папок — отключить', 'Проводник перестаёт угадывать тип папок (быстрее). Отключает группировку.'],
 ko=['폴더 자동 검색 — 끄기', '탐색기가 폴더 종류를 추측하지 않아 빨라집니다. 그룹화가 꺼집니다.'])
add('w:WPFTweaksUTC',
 pt=['Data e hora — relógio em UTC', 'Só para quem faz dual boot com Linux: corrige o relógio trocando entre sistemas.'],
 es=['Fecha y hora — reloj en UTC', 'Solo para dual boot con Linux: corrige el reloj al cambiar de sistema.'],
 ja=['日付と時刻 — UTC に設定', 'Linux とのデュアルブート専用。OS 切り替え時の時刻ずれを修正。'],
 ru=['Дата и время — часы в UTC', 'Только для двойной загрузки с Linux: исправляет время при переключении.'],
 ko=['날짜·시간 — UTC로 설정', 'Linux 듀얼 부팅 전용: OS 전환 시 시계 어긋남을 고칩니다.'])
add('w:WPFTweaksDisableWarningForUnsignedRdp',
 pt=['Aviso de RDP sem assinatura — desativar', 'Remove o alerta ao abrir arquivos .rdp sem assinatura. Reduz uma proteção de segurança.'],
 es=['Aviso de RDP sin firmar — desactivar', 'Quita la alerta al abrir archivos .rdp sin firma. Reduce una protección.'],
 ja=['署名なし RDP の警告 — 無効化', '署名のない .rdp を開くときの警告を消します。保護が弱まります。'],
 ru=['Предупреждение о неподписанных RDP — отключить', 'Убирает предупреждение для неподписанных .rdp. Снижает защиту.'],
 ko=['서명 없는 RDP 경고 — 끄기', '서명되지 않은 .rdp를 열 때의 경고를 없앱니다. 보호가 약해집니다.'])
add('w:WPFTweaksRevertStartMenu',
 pt=['Menu Iniciar — layout anterior', 'Traz de volta o layout antigo do Iniciar (antes do novo do 25H2). Não funciona nas versões mais novas.'],
 es=['Menú Inicio — diseño anterior', 'Recupera el diseño anterior de Inicio (antes del nuevo de 25H2). No funciona en versiones recientes.'],
 ja=['スタートメニュー — 以前のレイアウト', '25H2 以前のスタートのレイアウトに戻します。新しいバージョンでは無効。'],
 ru=['Меню «Пуск» — прежний вид', 'Возвращает старый «Пуск» (до 25H2). В новых версиях не работает.'],
 ko=['시작 메뉴 — 이전 레이아웃', '25H2 이전 시작 메뉴 레이아웃을 복원합니다. 최신 버전에서는 작동 안 함.'])
add('w:WPFToggleDetailedBSoD',
 pt=['Tela azul detalhada', 'Mostra mais informações técnicas quando o PC dá tela azul.'],
 es=['Pantalla azul detallada', 'Muestra más información técnica cuando hay pantallazo azul.'],
 ja=['詳細なブルースクリーン', 'ブルースクリーン時に詳しい技術情報を表示します。'],
 ru=['Подробный синий экран', 'Показывает больше технических данных при BSoD.'],
 ko=['자세한 블루스크린', '블루스크린 때 더 많은 기술 정보를 표시합니다.'])
add('w:WPFToggleVerboseLogon',
 pt=['Mensagens detalhadas no logon', 'Mostra o que o Windows está fazendo ao ligar/desligar (ajuda a achar lentidão).'],
 es=['Mensajes detallados al iniciar sesión', 'Muestra qué hace Windows al encender/apagar (ayuda a encontrar lentitud).'],
 ja=['ログオン時の詳細メッセージ', '起動・終了時の処理内容を表示します（遅い原因探しに）。'],
 ru=['Подробные сообщения при входе', 'Показывает, что делает Windows при запуске и выключении.'],
 ko=['로그온 상세 메시지', '시작·종료 시 Windows가 하는 일을 표시합니다(느린 원인 찾기).'])
add('w:WPFToggleLongPaths',
 pt=['Caminhos longos', 'Permite caminhos com mais de 260 caracteres (projetos, node_modules, mods).'],
 es=['Rutas largas', 'Permite rutas de más de 260 caracteres (proyectos, node_modules, mods).'],
 ja=['長いパス', '260 文字を超えるパスを許可します（プロジェクト、node_modules、MOD）。'],
 ru=['Длинные пути', 'Разрешает пути длиннее 260 символов (проекты, node_modules, моды).'],
 ko=['긴 경로', '260자를 넘는 경로를 허용합니다(프로젝트, node_modules, 모드).'])
add('w:WPFToggleS3Sleep',
 pt=['Suspensão S3', 'Troca o Modern Standby pela suspensão S3 clássica (CPU desliga de verdade). Nem todo notebook suporta.'],
 es=['Suspensión S3', 'Cambia Modern Standby por la suspensión S3 clásica (la CPU se apaga de verdad). No todos los portátiles la admiten.'],
 ja=['S3 スリープ', 'Modern Standby を従来の S3 スリープに切り替え（CPU が完全停止）。非対応機あり。'],
 ru=['Сон S3', 'Меняет Modern Standby на классический S3 (CPU реально выключается). Поддерживают не все ноутбуки.'],
 ko=['S3 절전', 'Modern Standby를 고전 S3 절전으로 바꿉니다(CPU 완전 정지). 미지원 노트북 있음.'])
add('w:WPFToggleBatteryPercentage',
 pt=['Porcentagem da bateria na bandeja', 'Mostra o número da bateria ao lado do ícone.'],
 es=['Porcentaje de batería en la bandeja', 'Muestra el número de la batería junto al icono.'],
 ja=['トレイにバッテリー残量 %', 'アイコンの横にバッテリーの数値を表示します。'],
 ru=['Процент заряда в трее', 'Показывает процент заряда рядом со значком.'],
 ko=['트레이에 배터리 %', '아이콘 옆에 배터리 숫자를 표시합니다.'])
add('w:WPFToggleNewOutlook',
 pt=['Novo Outlook', 'Garante que o novo aplicativo do Outlook seja usado.'],
 es=['Nuevo Outlook', 'Garantiza que se use la nueva app de Outlook.'],
 ja=['新しい Outlook', '新しい Outlook アプリを使うようにします。'],
 ru=['Новый Outlook', 'Используется новое приложение Outlook.'],
 ko=['새 Outlook', '새 Outlook 앱을 사용하도록 합니다.'])
add('w:WPFToggleScrollbars',
 pt=['Barras de rolagem sempre visíveis', 'Ligado: barras sempre aparecem. Desligado: o Windows esconde quando não usa.'],
 es=['Barras de desplazamiento siempre visibles', 'Activado: siempre se ven. Desactivado: Windows las oculta si no se usan.'],
 ja=['スクロールバーを常に表示', 'オン：常に表示。オフ：使わないときは非表示。'],
 ru=['Полосы прокрутки всегда видны', 'Вкл.: всегда видны. Выкл.: Windows скрывает их без использования.'],
 ko=['스크롤 막대 항상 표시', '켜면 항상 표시, 끄면 사용하지 않을 때 숨김.'])
add('w:WPFToggleNumLock',
 pt=['Num Lock ao ligar', 'Liga o Num Lock automaticamente ao iniciar o PC.'],
 es=['Bloq Num al encender', 'Activa Bloq Num automáticamente al iniciar el PC.'],
 ja=['起動時に Num Lock', 'PC 起動時に Num Lock を自動でオンにします。'],
 ru=['Num Lock при включении', 'Автоматически включает Num Lock при запуске.'],
 ko=['부팅 시 Num Lock', 'PC 시작 시 Num Lock을 자동으로 켭니다.'])
add('w:WPFToggleLoginBlur',
 pt=['Desfoque acrílico na tela de login', 'Liga/desliga o efeito de desfoque no fundo da tela de entrada.'],
 es=['Desenfoque acrílico en el inicio de sesión', 'Activa/desactiva el desenfoque del fondo de la pantalla de inicio de sesión.'],
 ja=['ログイン画面のアクリルぼかし', 'サインイン画面の背景ぼかしを切り替えます。'],
 ru=['Акриловое размытие на экране входа', 'Включает/выключает размытие фона экрана входа.'],
 ko=['로그인 화면 아크릴 흐림', '로그인 화면 배경 흐림 효과를 켜고 끕니다.'])
add('w:WPFToggleDisableLockscreen',
 pt=['Pular tela de bloqueio', 'Vai direto para a tela de senha ao ligar e ao acordar.'],
 es=['Omitir pantalla de bloqueo', 'Va directo a la contraseña al encender y al despertar.'],
 ja=['ロック画面をスキップ', '起動・復帰時に直接サインイン画面へ進みます。'],
 ru=['Пропускать экран блокировки', 'Сразу экран ввода пароля при включении и пробуждении.'],
 ko=['잠금 화면 건너뛰기', '부팅·절전 해제 시 바로 로그인 화면으로 갑니다.'])

T.update({"f:WPFFeaturesdotnet": {"pt": [".NET Framework (versões 2, 3 e 4) — ativar", "Necessário para muitos programas e jogos antigos."], "es": [".NET Framework (versiones 2, 3 y 4) — activar", "Necesario para muchos programas y juegos antiguos."], "ja": [".NET Framework（2・3・4）— 有効化", "古いプログラムやゲームの多くに必要です。"], "ru": [".NET Framework (2, 3 и 4) — включить", "Нужен многим старым программам и играм."], "ko": [".NET Framework(2, 3, 4) — 사용", "오래된 프로그램과 게임 다수에 필요합니다."]}, "f:WPFFeatureshyperv": {"pt": ["Hyper-V — ativar", "Máquinas virtuais da Microsoft (Windows Pro). Pode atrapalhar alguns anti-cheats e outros virtualizadores."], "es": ["Hyper-V — activar", "Máquinas virtuales de Microsoft (Windows Pro). Puede afectar a algunos anti-cheat y otros virtualizadores."], "ja": ["Hyper-V — 有効化", "Microsoft の仮想マシン（Windows Pro）。一部のアンチチートや他の仮想化ソフトと競合することがあります。"], "ru": ["Hyper-V — включить", "Виртуальные машины Microsoft (Windows Pro). Может мешать некоторым античитам и другим гипервизорам."], "ko": ["Hyper-V — 사용", "Microsoft 가상 머신(Windows Pro). 일부 안티치트·가상화 프로그램과 충돌할 수 있음."]}, "f:WPFFeatureslegacymedia": {"pt": ["Mídia legada (WMP, DirectPlay) — ativar", "Componentes antigos que jogos e programas de outras eras do Windows ainda pedem."], "es": ["Multimedia heredada (WMP, DirectPlay) — activar", "Componentes antiguos que aún piden juegos y programas viejos."], "ja": ["レガシーメディア（WMP、DirectPlay）— 有効化", "古いゲームやプログラムが必要とする旧コンポーネント。"], "ru": ["Устаревшие компоненты (WMP, DirectPlay) — включить", "Старые компоненты, которые до сих пор нужны старым играм и программам."], "ko": ["레거시 미디어(WMP, DirectPlay) — 사용", "옛날 게임·프로그램이 요구하는 구형 구성 요소."]}, "f:WPFFeaturewsl": {"pt": ["Subsistema do Windows para Linux (WSL) — ativar", "Roda programas Linux direto no Windows, sem máquina virtual separada."], "es": ["Subsistema de Windows para Linux (WSL) — activar", "Ejecuta programas de Linux directamente en Windows."], "ja": ["Windows Subsystem for Linux（WSL）— 有効化", "Linux のプログラムを Windows 上で直接実行します。"], "ru": ["Подсистема Windows для Linux (WSL) — включить", "Запускает программы Linux прямо в Windows."], "ko": ["Linux용 Windows 하위 시스템(WSL) — 사용", "Linux 프로그램을 Windows에서 바로 실행합니다."]}, "f:WPFFeaturenfs": {"pt": ["NFS (Network File System) — ativar", "Acesso a pastas compartilhadas via NFS (servidores Linux/NAS)."], "es": ["NFS — activar", "Acceso a carpetas compartidas por NFS (servidores Linux/NAS)."], "ja": ["NFS — 有効化", "NFS 共有フォルダー（Linux サーバー/NAS）にアクセスします。"], "ru": ["NFS — включить", "Доступ к общим папкам по NFS (серверы Linux/NAS)."], "ko": ["NFS — 사용", "NFS 공유 폴더(Linux 서버/NAS)에 접근합니다."]}, "f:WPFFeatureRegBackup": {"pt": ["Backup diário do registro (00:30) — ativar", "Volta a fazer o backup automático do registro que a Microsoft desligou no Windows 10 1803."], "es": ["Copia diaria del registro (00:30) — activar", "Reactiva la copia automática del registro que Microsoft desactivó en Windows 10 1803."], "ja": ["レジストリの毎日バックアップ（0:30）— 有効化", "Windows 10 1803 で無効化された自動バックアップを復活させます。"], "ru": ["Ежедневная копия реестра (00:30) — включить", "Возвращает автокопирование реестра, отключённое в Windows 10 1803."], "ko": ["레지스트리 매일 백업(00:30) — 사용", "Windows 10 1803에서 꺼진 자동 백업을 되살립니다."]}, "f:WPFFeatureEnableLegacyRecovery": {"pt": ["Recuperação clássica pelo F8 — ativar", "Volta a tela de Opções Avançadas de Inicialização no F8 (Modo de Segurança etc.)."], "es": ["Recuperación clásica con F8 — activar", "Recupera la pantalla de Opciones avanzadas de arranque con F8."], "ja": ["F8 による従来の回復 — 有効化", "F8 で詳細ブート オプション（セーフモードなど）を表示します。"], "ru": ["Классическое восстановление по F8 — включить", "Возвращает меню дополнительных вариантов загрузки по F8."], "ko": ["F8 클래식 복구 — 사용", "F8로 고급 부팅 옵션(안전 모드 등)을 다시 표시합니다."]}, "f:WPFFeatureDisableLegacyRecovery": {"pt": ["Recuperação clássica pelo F8 — desativar", "Remove a tela do F8 e volta ao comportamento padrão."], "es": ["Recuperación clásica con F8 — desactivar", "Quita la pantalla de F8 y vuelve al comportamiento predeterminado."], "ja": ["F8 による従来の回復 — 無効化", "F8 の画面を削除し既定の動作に戻します。"], "ru": ["Классическое восстановление по F8 — отключить", "Убирает меню F8 и возвращает стандартное поведение."], "ko": ["F8 클래식 복구 — 끄기", "F8 화면을 없애고 기본 동작으로 돌아갑니다."]}, "f:WPFFeaturesSandbox": {"pt": ["Área Restrita do Windows (Sandbox) — ativar", "Uma máquina virtual descartável para testar programas suspeitos com segurança (Windows Pro)."], "es": ["Espacio aislado de Windows (Sandbox) — activar", "Una máquina virtual desechable para probar programas sospechosos (Windows Pro)."], "ja": ["Windows サンドボックス — 有効化", "怪しいプログラムを安全に試せる使い捨ての仮想環境（Windows Pro）。"], "ru": ["Песочница Windows — включить", "Одноразовая виртуальная машина для безопасной проверки программ (Windows Pro)."], "ko": ["Windows 샌드박스 — 사용", "의심스러운 프로그램을 안전하게 시험하는 일회용 가상 환경(Windows Pro)."]}})
import json, sys
out = sys.argv[1]
json.dump(T, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(T), 'itens')
