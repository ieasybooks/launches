import XCTest

// Captures the iOS app for the launch films. Copied into a scratch faqieh-ios worktree by
// capture/ios/run.sh; it is not part of the faqieh-ios repository.
//
// Runner environment (TEST_RUNNER_ prefix stripped by xcodebuild):
//   FAQIEH_BASE_URL       https://faqieh.com
//   FAQIEH_TEST_EMAIL     demo account
//   FAQIEH_TEST_PASSWORD  demo account
//   FAQIEH_SHOT_DIR       where PNGs are written (the simulator shares the Mac's file system)
//   FAQIEH_SHOTS          optional comma-separated shot names to capture
@MainActor
final class LaunchCaptureUITests: NavigationUITestCase {
    // One persistent, isolated web data store for every launch: sign in once, stay signed in.
    static let session = UUID(uuidString: "6A1F0C2E-6B1D-4E0B-9E5A-FA91E4C0D001")!
    var environment: [String: String] { ProcessInfo.processInfo.environment }
    var origin: String { environment["FAQIEH_BASE_URL"] ?? "https://faqieh.com" }
    /// The film's language for the media shot (FAQIEH_LOCALE, default ar); other languages save as <shot>-<locale>.
    var filmLocale: String { environment["FAQIEH_LOCALE"] ?? "ar" }
    var suffix: String { filmLocale == "ar" ? "" : "-\(filmLocale)" }

    func launch(_ path: String, locale: String = "ar", theme: String = "light") -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-faqieh.locale", locale, "-faqieh.theme", theme]
        app.launchEnvironment["FAQIEH_BASE_URL"] = origin + path
        app.launchEnvironment["FAQIEH_TEST_ISOLATED_SESSION"] = "1"
        app.launchEnvironment["FAQIEH_TEST_SESSION_ID"] = Self.session.uuidString
        app.launchEnvironment["FAQIEH_TEST_KEEP_PREFERENCES"] = "1"
        app.launch()
        waitForStartup(app)
        return app
    }

    func settle(_ app: XCUIApplication, _ seconds: TimeInterval = 3) {
        _ = app.webViews.firstMatch.waitForExistence(timeout: 20)
        Thread.sleep(forTimeInterval: seconds)
    }

    func shot(_ name: String) throws {
        let dir = URL(fileURLWithPath: environment["FAQIEH_SHOT_DIR"] ?? NSTemporaryDirectory())
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        try XCUIScreen.main.screenshot().pngRepresentation.write(to: dir.appendingPathComponent("\(name).png"))
    }

    func wanted(_ name: String) -> Bool {
        guard let list = environment["FAQIEH_SHOTS"], !list.isEmpty else { return true }
        return list.split(separator: ",").map(String.init).contains(name)
    }

    func dismissPushInvitation(_ app: XCUIApplication) {
        let later = app.webViews.buttons.matching(NSPredicate(format: "label IN %@", ["لاحقًا", "Later", "Not now"])).firstMatch
        if later.waitForExistence(timeout: 3) { later.tap(); Thread.sleep(forTimeInterval: 1) }
    }

    func test01SignIn() throws {
        let (email, password) = try credentials()
        let app = launch("/en", locale: "en")
        settle(app)
        // Already signed in from an earlier run: the navigation bar has no sign-in button.
        guard app.navigationBars.buttons["app-sign-in"].firstMatch.exists else { return }
        openSignIn(app)
        enterCredentials(app, email: email, password: password)
        XCTAssertTrue(app.navigationBars.buttons["app-sign-in"].firstMatch.waitForNonExistence(timeout: 30), "Sign-in did not complete")
    }

    func test02Home() throws {
        guard wanted("ios-home") else { return }
        let app = launch("/ar")
        settle(app)
        dismissPushInvitation(app)
        try shot("ios-home")
    }

    func test03Search() throws {
        guard wanted("ios-search") else { return }
        let app = launch("/ar")
        settle(app)
        dismissPushInvitation(app)
        selectTab("البحث", in: app)
        settle(app, 2)
        let field = app.webViews.searchFields.firstMatch.exists ? app.webViews.searchFields.firstMatch : app.webViews.textFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 15))
        field.tap()
        field.typeText("بر الوالدين بعد موتهما\n")
        settle(app, 5)
        try shot("ios-search")
    }

    func test04Media() throws {
        guard wanted("ios-media") else { return }
        // the devices lesson, studying at 3:58 (the transcript on its passage, as the web and Android show it). The app
        // opens lessons with hosted audio on the audio (faqieh-web-app #551); the films show the video, as the owner
        // asked (2026-12-05), so «فيديو» is chosen before the shot. Media pages in the app show no comments.
        let app = launch("/\(filmLocale)/media/1597?t=238&panel=transcript", locale: filmLocale) // سعيد الكملي, «سيرة الحبيب 23»
        settle(app, 4)
        chooseVideo(app)
        settle(app, 10) // YouTube's cover: a black box for the first seconds after a cold start
        try shot("ios-media\(suffix)")
    }

    /// The player's «فيديو» (Video) source, where the app opened the lesson on its audio.
    func chooseVideo(_ app: XCUIApplication) {
        let video = app.webViews.buttons.matching(NSPredicate(format: "label IN %@", ["فيديو", "Video"])).firstMatch
        if video.waitForExistence(timeout: 10) { video.tap() }
    }

    func test05MySpace() throws {
        guard wanted("ios-myspace") else { return }
        let app = launch("/ar")
        settle(app)
        dismissPushInvitation(app)
        selectTab("مساحتي", in: app)
        settle(app, 3)
        try shot("ios-myspace")
    }

    func test06MashayikhMedia() throws {
        // a مشايخ film's lesson where the demo account left it: the generic film's (سعد الخثلان, «لطائف الفوائد» 147, 2:51)
        // or a personal film's (FAQIEH_M_TAG m<id>, FAQIEH_M_MEDIA "<media>?t=<s>", capture/ios/run.sh);
        // capture/ios/patch_comments.py … -m rewrites its comment preview
        let tag = environment["FAQIEH_M_TAG"].flatMap { $0.isEmpty ? nil : $0 } ?? "m"
        guard wanted("ios-\(tag)-media") else { return }
        let target = environment["FAQIEH_M_MEDIA"].flatMap { $0.isEmpty ? nil : $0 } ?? "352762?t=171"
        // studying, on the transcript (as the web and Android show it), the video chosen over the audio (see test04Media)
        let app = launch("/\(filmLocale)/media/\(target)&panel=transcript", locale: filmLocale)
        settle(app, 4)
        chooseVideo(app)
        settle(app, 10)
        try shot("ios-\(tag)-media\(suffix)")
    }

    /// The first element matching `label` that sits lowest on screen (a filter header below a tab of the same name).
    func lowest(_ query: XCUIElementQuery, _ label: String) -> XCUIElement {
        let all = query.matching(NSPredicate(format: "label == %@", label)).allElementsBoundByIndex.filter { $0.exists && $0.isHittable }
        return all.max { $0.frame.minY < $1.frame.minY } ?? query[label].firstMatch
    }

    func test07FeatureSearch() throws {
        // feature film 1 (البحث في فقيه): the question, its live results, the speaker filter found with a misspelled
        // name, his result, and his lesson opened on the minute (محمد محمود ولد أحمد الشيخ الشنقيطي, media 82586, 22:57)
        guard wanted("ios-f1") else { return }
        let app = launch("/ar")
        settle(app)
        dismissPushInvitation(app)
        selectTab("البحث", in: app)
        settle(app, 2)
        let field = app.webViews.searchFields.firstMatch.exists ? app.webViews.searchFields.firstMatch : app.webViews.textFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 15))
        field.tap()
        field.typeText("أيهما أفضل طلب العلم أم النوافل")
        settle(app, 4)
        try shot("ios-f1-typing")
        field.typeText("\n")
        settle(app, 3)
        try shot("ios-f1-results")
        let filters = app.webViews.buttons["تصفية"].firstMatch
        XCTAssertTrue(filters.waitForExistence(timeout: 10))
        filters.tap()
        Thread.sleep(forTimeInterval: 1.5)
        lowest(app.webViews.buttons, "المتحدثون").tap()
        Thread.sleep(forTimeInterval: 2)
        let speaker = app.webViews.searchFields["ابحث عن متحدث…"].firstMatch
        XCTAssertTrue(speaker.waitForExistence(timeout: 10))
        speaker.tap()
        speaker.typeText("الشنكيطي")
        settle(app, 3)
        try shot("ios-f1-typo")
        let him = app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "ولد أحمد الشيخ")).firstMatch
        XCTAssertTrue(him.waitForExistence(timeout: 10))
        him.tap()
        settle(app, 3)
        try shot("ios-f1-picked")
        // with a filter applied the button is labelled «خيارات تصفية مطبّقة: 1»
        app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", "تصفية")).firstMatch.tap()
        settle(app, 3)
        try shot("ios-f1-filtered")
        let hit = app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "22:57")).firstMatch
        XCTAssertTrue(hit.waitForExistence(timeout: 10))
        hit.tap()
        settle(app, 6)
        try shot("ios-f1-media")
    }

    /// Writes when a step of a recorded take happens (epoch seconds), beside the recording (capture/ios/run.sh writes
    /// when the recording started), so the film can cut the take at its steps.
    func mark(_ name: String) {
        let dir = URL(fileURLWithPath: environment["FAQIEH_SHOT_DIR"] ?? NSTemporaryDirectory())
        let file = dir.appendingPathComponent("marks.txt")
        let line = String(format: "%@ %.3f\n", name, Date().timeIntervalSince1970)
        if let handle = try? FileHandle(forWritingTo: file) {
            handle.seekToEndOfFile(); handle.write(line.data(using: .utf8)!); try? handle.close()
        } else {
            try? line.write(to: file, atomically: true, encoding: .utf8)
        }
    }


    /// Types like a person (XCUITest's typeText runs ~30 characters a second): one character at a time.
    func typeSlowly(_ element: XCUIElement, _ text: String, gap: TimeInterval = 0.06) {
        for ch in text {
            element.typeText(String(ch))
            Thread.sleep(forTimeInterval: gap)
        }
    }

    /// One step of a recorded take: the element is found first (a lookup in the web view takes up to 2 s), then the
    /// step is marked, then tapped, so the mark is within a tap's latency of what the screen shows.
    func act(_ name: String, _ element: XCUIElement, hold: TimeInterval) {
        XCTAssertTrue(element.waitForExistence(timeout: 15), "\(name): not found")
        _ = element.frame
        mark(name)
        element.tap()
        Thread.sleep(forTimeInterval: hold)
    }

    func test08FeatureSearchTake() throws {
        // feature film 1's take, recorded (FAQIEH_RECORD=ios-f1-take): every step held long enough to cut cleanly
        guard wanted("ios-f1-take") else { return }
        let app = launch("/ar")
        settle(app)
        dismissPushInvitation(app)
        // the app reopens on the tab and the search it was left on: start from the home tab, the search cleared
        selectTab("البحث", in: app)
        settle(app, 2)
        let field = app.webViews.searchFields.firstMatch.exists ? app.webViews.searchFields.firstMatch : app.webViews.textFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 15))
        if let current = field.value as? String, !current.isEmpty, current != field.placeholderValue {
            field.tap()
            field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: current.count + 2))
            field.typeText("\n")
            settle(app, 2)
        }
        selectTab("الرئيسية", in: app)
        settle(app, 3)
        let searchTab = app.tabBars.buttons["البحث"].firstMatch.exists ? app.tabBars.buttons["البحث"].firstMatch : app.buttons["البحث"].firstMatch
        act("search-tab", searchTab, hold: 2.5)
        act("tap-field", field, hold: 1.5)
        mark("type-question")
        typeSlowly(field, "أيهما أفضل طلب العلم أم النوافل")
        mark("typed-question")
        Thread.sleep(forTimeInterval: 4)
        mark("submit")
        field.typeText("\n")
        Thread.sleep(forTimeInterval: 3)
        act("open-filters", app.webViews.buttons["تصفية"].firstMatch, hold: 2)
        act("open-speakers", lowest(app.webViews.buttons, "المتحدثون"), hold: 2.5)
        let speaker = app.webViews.searchFields["ابحث عن متحدث…"].firstMatch
        act("tap-speaker-field", speaker, hold: 1.5)
        mark("type-name")
        typeSlowly(speaker, "الشنكيطي", gap: 0.1)
        mark("typed-name")
        Thread.sleep(forTimeInterval: 3.5)
        act("pick", app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "ولد أحمد الشيخ")).firstMatch, hold: 3)
        act("open-duration", lowest(app.webViews.buttons, "المدة"), hold: 2)
        act("tap-minimum", app.webViews.textFields.matching(NSPredicate(format: "label CONTAINS %@", "الحد الأدنى")).firstMatch, hold: 1.5)
        mark("type-minimum")
        typeSlowly(app.webViews.textFields.matching(NSPredicate(format: "label CONTAINS %@", "الحد الأدنى")).firstMatch, "20", gap: 0.15)
        Thread.sleep(forTimeInterval: 1.5)
        act("apply-duration", app.webViews.buttons["تطبيق المدة"].firstMatch, hold: 3)
        act("open-date", lowest(app.webViews.buttons, "تاريخ النشر"), hold: 2.5)
        // with a filter applied the button is labelled «خيارات تصفية مطبّقة: 2»
        act("close-filters", app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", "تصفية")).firstMatch, hold: 2.5)
        // aria-haspopup="listbox": not a plain button to XCUITest
        let sort = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "الترتيب")).allElementsBoundByIndex.first { $0.isHittable }
        act("open-sort", sort ?? app.webViews.buttons["الترتيب: الأكثر صلة"].firstMatch, hold: 2)
        // the menu's own option (the button behind it shows the same words): the lowest one on screen
        act("pick-sort", lowest(app.webViews.descendants(matching: .any), "الأكثر صلة"), hold: 3)
        act("open-hit", app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "22:57")).firstMatch, hold: 6)
        act("back", navigationButtons(in: app).firstMatch, hold: 3)
        act("tap-field-again", field, hold: 1.5)
        if let current = field.value as? String, !current.isEmpty, current != field.placeholderValue {
            field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: current.count))
        }
        mark("type-name-query")
        typeSlowly(field, "الشنقيطي")
        mark("submit-name-query")
        field.typeText("\n")
        Thread.sleep(forTimeInterval: 3.5)
        for tab in ["المواد", "قوائم التشغيل", "المتحدثون", "القنوات"] {
            let button = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", tab)).allElementsBoundByIndex
                .filter { $0.isHittable }.min { $0.frame.minY < $1.frame.minY }
            act("tab-\(tab)", button ?? app.webViews.buttons[tab].firstMatch, hold: 2.5)
        }
        mark("end")
        try shot("ios-f1-take-end")
    }

    // MARK: feature film 1 on the new UI (2026-12-06)

    /// A step of a recorded take with where it happened: "<name>\t<epoch>\t<x y w h>" (points), so the film can draw the
    /// touch where the finger went and frame what a step is about.
    func markAt(_ name: String, _ element: XCUIElement?) {
        let dir = URL(fileURLWithPath: environment["FAQIEH_SHOT_DIR"] ?? NSTemporaryDirectory())
        let file = dir.appendingPathComponent("marks.txt")
        var line = String(format: "%@\t%.3f", name, Date().timeIntervalSince1970)
        if let f = element?.frame { line += String(format: "\t%.1f %.1f %.1f %.1f", f.minX, f.minY, f.width, f.height) }
        line += "\n"
        if let handle = try? FileHandle(forWritingTo: file) {
            handle.seekToEndOfFile(); handle.write(line.data(using: .utf8)!); try? handle.close()
        } else {
            try? line.write(to: file, atomically: true, encoding: .utf8)
        }
    }

    /// Finds the element, writes the step with its frame, taps it and waits.
    func step(_ name: String, _ element: XCUIElement, hold: TimeInterval) {
        XCTAssertTrue(element.waitForExistence(timeout: 15), "\(name): not found")
        _ = element.frame
        markAt(name, element)
        element.tap()
        Thread.sleep(forTimeInterval: hold)
    }

    /// Where something is on screen, written without touching it (what a line of narration points at).
    func locate(_ name: String, _ element: XCUIElement) {
        if element.waitForExistence(timeout: 5) { markAt(name, element) }
    }

    /// The hittable element matching `predicate` that sits highest (or lowest) on screen.
    func pick(_ query: XCUIElementQuery, _ predicate: NSPredicate, lowest: Bool = false) -> XCUIElement {
        let all = query.matching(predicate).allElementsBoundByIndex.filter { $0.exists && $0.isHittable }
        let found = lowest ? all.max { $0.frame.minY < $1.frame.minY } : all.min { $0.frame.minY < $1.frame.minY }
        return found ?? query.matching(predicate).firstMatch
    }

    /// The keyboard's search (return) key.
    func returnKey(_ app: XCUIApplication) -> XCUIElement? {
        // with a hardware keyboard the software one is kept off screen: its keys exist but cannot be tapped
        let key = app.keyboards.buttons.matching(NSPredicate(format: "label IN %@ OR identifier IN %@", ["بحث", "ابحث", "Search", "search"], ["Search", "search"])).firstMatch
        guard key.waitForExistence(timeout: 2), key.isHittable, key.frame.maxY <= app.frame.maxY else { return nil }
        return key
    }

    /// Puts the keyboard away with the accessory bar's «تم» (Done) when it is still up, as a step of the take.
    func dismissKeyboard(_ app: XCUIApplication, _ name: String) {
        Thread.sleep(forTimeInterval: 0.5)
        guard app.keyboards.firstMatch.exists else { return }
        let done = app.buttons.matching(NSPredicate(format: "label IN %@ OR identifier IN %@", ["تم", "تمّ", "Done"], ["Done"])).allElementsBoundByIndex
            .first { $0.exists && $0.isHittable }
        if let done { step(name, done, hold: 2.5) }
    }

    func searchField(_ app: XCUIApplication) -> XCUIElement {
        app.webViews.searchFields.firstMatch.exists ? app.webViews.searchFields.firstMatch : app.webViews.textFields.firstMatch
    }

    /// The search page as a new visitor finds it: no query, no filters, no recent searches, sorted by relevance.
    func resetSearch(_ app: XCUIApplication) {
        let field = searchField(app)
        XCTAssertTrue(field.waitForExistence(timeout: 15))
        if let current = field.value as? String, !current.isEmpty, current != field.placeholderValue {
            field.tap()
            field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: current.count + 2))
            if let key = returnKey(app) { key.tap() } else { field.typeText("\n") }
            Thread.sleep(forTimeInterval: 2)
        }
        // a filter left on from an earlier take: «خيارات تصفية مطبّقة: n» → clear them all
        let applied = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", "مطبّقة")).firstMatch
        if applied.exists {
            applied.tap()
            Thread.sleep(forTimeInterval: 1.5)
            let clear = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", "مسح الكل")).firstMatch
            if clear.waitForExistence(timeout: 3) { clear.tap(); Thread.sleep(forTimeInterval: 1.5) }
            app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", "تصفية")).firstMatch.tap()
            Thread.sleep(forTimeInterval: 1.5)
        }
        // recent searches (localStorage) stand in for the suggestions a new visitor sees
        let clearRecent = app.webViews.buttons["مسح"].firstMatch
        if clearRecent.waitForExistence(timeout: 2) { clearRecent.tap(); Thread.sleep(forTimeInterval: 1.5) }
        // the keyboard covers the tab bar: put it away with the accessory bar's «تم», or the tab switch that follows
        // taps the keyboard instead (the take then opened on the search page, not Home)
        if app.keyboards.firstMatch.exists {
            let done = app.buttons.matching(NSPredicate(format: "label IN %@ OR identifier IN %@", ["تم", "تمّ", "Done"], ["Done"])).allElementsBoundByIndex
                .first { $0.exists && $0.isHittable }
            done?.tap()
            Thread.sleep(forTimeInterval: 1.5)
        }
        XCTAssertFalse(app.keyboards.firstMatch.exists, "the keyboard is still up after the reset")
    }

    /// Types `text` one letter at a time, each letter written as a step ("<name>-k<i>") just before it is typed: the film
    /// finds the frame where each letter lands, shows the letters at a person's pace and puts a key sound on each.
    func typeSlowly(_ field: XCUIElement, _ text: String, _ name: String) {
        markAt(name, field)
        for (i, letter) in text.enumerated() {
            markAt("\(name)-k\(i)", field)
            field.typeText(String(letter))
        }
        markAt("\(name)-done", field)
    }

    /// Deletes `count` letters one at a time, each written as a step ("<name>-k<i>").
    func eraseSlowly(_ field: XCUIElement, _ count: Int, _ name: String) {
        markAt(name, field)
        for i in 0..<count {
            markAt("\(name)-k\(i)", field)
            field.typeText(XCUIKeyboardKey.delete.rawValue)
        }
        markAt("\(name)-done", field)
    }

    /// A tap at a point of an element (normalized offset), written as a step whose box is that point.
    func tapPoint(_ name: String, _ element: XCUIElement, dx: CGFloat, dy: CGFloat, hold: TimeInterval) {
        XCTAssertTrue(element.waitForExistence(timeout: 15), "\(name): not found")
        let f = element.frame
        let x = f.minX + f.width * dx, y = f.minY + f.height * dy
        let dir = URL(fileURLWithPath: environment["FAQIEH_SHOT_DIR"] ?? NSTemporaryDirectory())
        let line = String(format: "%@\t%.3f\t%.1f %.1f %.1f %.1f\n", name, Date().timeIntervalSince1970, x - 1, y - 1, 2.0, 2.0)
        if let handle = try? FileHandle(forWritingTo: dir.appendingPathComponent("marks.txt")) {
            handle.seekToEndOfFile(); handle.write(line.data(using: .utf8)!); try? handle.close()
        }
        element.coordinate(withNormalizedOffset: CGVector(dx: dx, dy: dy)).tap()
        Thread.sleep(forTimeInterval: hold)
    }

    func test09FeatureSearchNewUI() throws {
        // feature film 1's take on the new UI (FAQIEH_RECORD=ios-f1n-take): the four-tab app (Home, Browse, My space and
        // the separate Search button), every step held long enough for the film to show it whole; every letter typed on
        // its own (the film shows each one land, with its key sound)
        guard wanted("ios-f1n-take") else { return }
        let app = launch("/ar")
        settle(app)
        dismissPushInvitation(app)
        selectTab("البحث", in: app)
        settle(app, 2)
        resetSearch(app)
        try shot("ios-f1n-reset")
        selectTab("الرئيسية", in: app)
        settle(app, 4)
        XCTAssertFalse(app.webViews.searchFields.firstMatch.isHittable, "the take must open on Home")
        try shot("ios-f1n-home")
        step("search-tab", tabButton("البحث", in: app), hold: 2.5)
        let field = searchField(app) // looked up on the search page (Home has no search field)
        // the search tab focuses its field itself where it can, the keyboard coming up with the page: tapping the field
        // again then only opens the edit menu (Paste, AutoFill)
        if !app.keyboards.firstMatch.exists { step("tap-field", field, hold: 2.2) }
        // the question in two bursts, as a person types it: answers arrive after the first and change after the second
        typeSlowly(field, "أيهما أفضل طلب العلم", "type-1")
        Thread.sleep(forTimeInterval: 4.5)
        typeSlowly(field, " أم النوافل", "type-2")
        Thread.sleep(forTimeInterval: 3.5)
        // no search key: the answers are already there, and tapping the filter puts the keyboard away with it
        try shot("ios-f1n-results")
        step("open-filters", app.webViews.buttons["تصفية"].firstMatch, hold: 2.5)
        try shot("ios-f1n-filters")
        step("open-speakers", lowest(app.webViews.buttons, "المتحدثون"), hold: 3)
        let speaker = app.webViews.searchFields["ابحث عن متحدث…"].firstMatch
        step("tap-speaker-field", speaker, hold: 2.5)
        typeSlowly(speaker, "الشنكيطي", "type-name")
        Thread.sleep(forTimeInterval: 3.5)
        try shot("ios-f1n-typo")
        step("pick", pick(app.webViews.staticTexts, NSPredicate(format: "label CONTAINS %@", "ولد أحمد الشيخ")), hold: 4)
        try shot("ios-f1n-picked")
        // the duration and the date, each opened (the sections are an accordion: opening one closes the one before)
        step("open-duration", lowest(app.webViews.buttons, "المدة"), hold: 2.5)
        try shot("ios-f1n-duration")
        step("open-date", lowest(app.webViews.buttons, "تاريخ النشر"), hold: 2.5)
        try shot("ios-f1n-date")
        // the order: its button sits outside the filters, so the one tap closes them and opens the order
        step("open-sort", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "الترتيب")), hold: 2.5)
        try shot("ios-f1n-sort")
        step("pick-sort", lowest(app.webViews.descendants(matching: .any), "الأكثر صلة"), hold: 3)
        step("open-hit", pick(app.webViews.staticTexts, NSPredicate(format: "label CONTAINS %@", "22:57")), hold: 6)
        try shot("ios-f1n-lesson-audio")
        let video = app.webViews.buttons.matching(NSPredicate(format: "label IN %@", ["فيديو", "Video"])).firstMatch
        if video.waitForExistence(timeout: 10) { step("video", video, hold: 12) }
        try shot("ios-f1n-lesson")
        step("back", navigationButtons(in: app).firstMatch, hold: 3)
        // his name searched instead: the field tapped left of the question (its end, right to left), so the caret lands
        // after its last letter; the question deleted letter by letter; his name typed
        tapPoint("tap-field-again", field, dx: 0.06, dy: 0.5, hold: 2.2)
        let current = (field.value as? String).flatMap { $0 == field.placeholderValue ? nil : $0 } ?? ""
        eraseSlowly(field, current.count, "erase")
        Thread.sleep(forTimeInterval: 0.8)
        typeSlowly(field, "الشنقيطي", "type-name-query")
        Thread.sleep(forTimeInterval: 3.5)
        try shot("ios-f1n-name")
        // each kind of result (the first tab tap also puts the keyboard away)
        for tab in ["المواد", "قوائم التشغيل", "المتحدثون", "القنوات"] {
            let button = pick(app.webViews.buttons, NSPredicate(format: "label CONTAINS %@", tab))
            step("tab-\(tab)", button, hold: 3)
            try shot("ios-f1n-tab-\(tab)")
        }
        markAt("end", nil)
    }

    /// A screenshot and the accessibility tree (labels, frames) beside it, for finding what a take must tap.
    func look(_ name: String, _ app: XCUIApplication) {
        try? shot(name)
        let dir = URL(fileURLWithPath: environment["FAQIEH_SHOT_DIR"] ?? NSTemporaryDirectory())
        try? app.debugDescription.write(to: dir.appendingPathComponent("\(name).txt"), atomically: true, encoding: .utf8)
    }

    /// The first hittable element whose label contains one of `labels`.
    func any(_ app: XCUIApplication, _ labels: [String]) -> XCUIElement? {
        for label in labels {
            let all = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", label)).allElementsBoundByIndex
            if let hit = all.first(where: { $0.exists && $0.isHittable }) { return hit }
        }
        return nil
    }

    func test11Explore234() throws {
        // feature films 2–4 on the new UI (exploration, nothing written to the account): what the lesson page offers on
        // the iPhone, with the accessibility tree of each screen
        guard wanted("x234") else { return }
        // film 2: سعيد الكملي, «شرح منظومة الألبيري» (2098), the transcript's search for «الكنز»
        var app = launch("/ar/media/2098")
        settle(app, 5)
        dismissPushInvitation(app)
        look("x2-open", app)
        chooseVideo(app)
        settle(app, 8)
        look("x2-video", app)
        if let search = any(app, ["ابحث في التفريغ", "البحث في التفريغ", "بحث في التفريغ"]) {
            search.tap(); Thread.sleep(forTimeInterval: 2.5)
            look("x2-search", app)
            let field = app.webViews.searchFields.firstMatch.exists ? app.webViews.searchFields.firstMatch : app.webViews.textFields.firstMatch
            if field.exists { field.tap(); Thread.sleep(forTimeInterval: 1); field.typeText("الكنز"); Thread.sleep(forTimeInterval: 4) }
            look("x2-found", app)
            if let time = any(app, ["1:03:29", "1:03:2"]) {
                time.tap(); Thread.sleep(forTimeInterval: 5)
                look("x2-jumped", app)
            }
        }
        if let menu = any(app, ["إجراءات المقطع", "خيارات المقطع", "المزيد"]) {
            menu.tap(); Thread.sleep(forTimeInterval: 2)
            look("x2-line-menu", app)
            app.swipeDown(); Thread.sleep(forTimeInterval: 1.5)
        }
        if let tools = any(app, ["أدوات الدرس"]) {
            tools.tap(); Thread.sleep(forTimeInterval: 2)
            look("x2-tools", app)
            if let dl = any(app, ["تحميل التفريغ"]) { dl.tap(); Thread.sleep(forTimeInterval: 2); look("x2-download", app) }
        }
        app.terminate()
        // film 3: سامي الصقير (272560) at «العلم صيد والكتابة قيده», studying
        app = launch("/ar/media/272560?t=2897&panel=transcript")
        settle(app, 5)
        chooseVideo(app)
        settle(app, 8)
        look("x3-open", app)
        if let menu = any(app, ["إجراءات المقطع", "خيارات المقطع", "المزيد"]) {
            menu.tap(); Thread.sleep(forTimeInterval: 2)
            look("x3-line-menu", app)
            app.swipeDown(); Thread.sleep(forTimeInterval: 1.5)
        }
        if let tools = any(app, ["أدوات الدرس"]) {
            tools.tap(); Thread.sleep(forTimeInterval: 2)
            look("x3-tools", app)
            if let book = any(app, ["الكُنَّاشة", "الكناشة"]) { book.tap(); Thread.sleep(forTimeInterval: 3); look("x3-notebook", app) }
        }
        selectTab("مساحتي", in: app)
        settle(app, 4)
        look("x3-myspace", app)
        app.swipeUp(); Thread.sleep(forTimeInterval: 2)
        look("x3-myspace-2", app)
        app.terminate()
        // film 4: عثمان الخميس (24823), the video, then «صوتيات», then the screen locked
        app = launch("/ar/media/24823?t=420")
        settle(app, 5)
        chooseVideo(app)
        settle(app, 8)
        look("x4-video", app)
        let play = any(app, ["تشغيل", "Play"])
        play?.tap(); Thread.sleep(forTimeInterval: 4)
        look("x4-playing", app)
        if let audio = any(app, ["صوتيات", "صوت"]) {
            audio.tap(); Thread.sleep(forTimeInterval: 4)
            look("x4-audio", app)
            let play2 = any(app, ["تشغيل"])
            play2?.tap(); Thread.sleep(forTimeInterval: 4)
            look("x4-audio-playing", app)
        }
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        Thread.sleep(forTimeInterval: 3)
        try? shot("x4-locked-dark")
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 3)
        try? shot("x4-lock-screen")
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        try? springboard.debugDescription.write(to: URL(fileURLWithPath: environment["FAQIEH_SHOT_DIR"] ?? NSTemporaryDirectory()).appendingPathComponent("x4-lock-screen.txt"), atomically: true, encoding: .utf8)
        Thread.sleep(forTimeInterval: 4)
        try? shot("x4-lock-screen-2")
    }

    func test15Explore7() throws {
        // feature film 7 (exploration, nothing written to the account): تصفّح, the speakers, لبيب نجيب's page (6), his
        // playlists, «شرح بداية الهداية» (408) and what it offers (progress, the scoped search, «تفضيل»)
        guard wanted("x7") else { return }
        let app = launch("/ar")
        settle(app, 5)
        dismissPushInvitation(app)
        look("x7-home", app)
        selectTab("تصفّح", in: app)
        settle(app, 4)
        look("x7-browse", app)
        app.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
        look("x7-browse-2", app)
        app.swipeDown(velocity: .slow); Thread.sleep(forTimeInterval: 1); app.swipeDown(velocity: .slow); Thread.sleep(forTimeInterval: 1.5)
        if let speakers = any(app, ["المتحدثون", "المتحدثين", "كل المتحدثين"]) {
            speakers.tap(); Thread.sleep(forTimeInterval: 4)
            look("x7-speakers", app)
            app.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
            look("x7-speakers-2", app)
        }
        app.terminate()
        let page = launch("/ar/speakers/6")
        settle(page, 5)
        look("x7-speaker", page)
        page.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
        look("x7-speaker-2", page)
        page.swipeDown(velocity: .slow); Thread.sleep(forTimeInterval: 1); page.swipeDown(velocity: .slow); Thread.sleep(forTimeInterval: 1.5)
        if let lists = any(page, ["قوائم التشغيل"]) {
            lists.tap(); Thread.sleep(forTimeInterval: 4)
            look("x7-speaker-lists", page)
            let course = page.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "بداية الهداية")).firstMatch
            reveal(course, in: page)
            look("x7-speaker-lists-2", page)
            if course.exists && course.isHittable { course.tap(); Thread.sleep(forTimeInterval: 5); look("x7-playlist-from-speaker", page) }
        }
        page.terminate()
        let list = launch("/ar/playlists/408")
        settle(list, 5)
        look("x7-playlist", list)
        list.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
        look("x7-playlist-2", list)
        list.swipeDown(velocity: .slow); Thread.sleep(forTimeInterval: 1); list.swipeDown(velocity: .slow); Thread.sleep(forTimeInterval: 1.5)
        if let search = any(list, ["البحث ضمن", "ابحث في", "بحث"]) {
            search.tap(); Thread.sleep(forTimeInterval: 3)
            look("x7-scoped", list)
        }
    }

    func test16F5Phone() throws {
        // feature film 5's last shot: the link «مشاركة من 18:47» opened on the iPhone, خالد إسماعيل's lesson (279342) on its
        // video at 18:47 (shots only; the film plays his video in the player)
        guard wanted("ios-f5") else { return }
        let app = openLesson("/ar/media/279342?t=1127.2")
        Thread.sleep(forTimeInterval: 2)
        look("f5-ios-open", app)
        let play = app.webViews.buttons["Play"].firstMatch
        if play.exists { play.tap(); Thread.sleep(forTimeInterval: 4); look("f5-ios-playing", app) }
    }

    /// Like typeSlowly, but waits `pause` s before the last letter, so the page's live search answers the last prefix
    /// before the whole word (fast typing let a stale answer, «لبي»'s empty one, land last).
    func typeSettled(_ field: XCUIElement, _ text: String, _ name: String, pause: TimeInterval = 1.6) {
        markAt(name, field)
        let letters = Array(text)
        for (i, letter) in letters.enumerated() {
            if i == letters.count - 1 { Thread.sleep(forTimeInterval: pause) }
            markAt("\(name)-k\(i)", field)
            field.typeText(String(letter))
        }
        markAt("\(name)-done", field)
    }

    func test17F7Take() throws {
        // feature film 7's take (FAQIEH_RECORD=ios-f7-take): تصفّح; «لبيب» typed in the speakers' search, his card; his page;
        // «تفضيل»; «بداية» typed in his playlists' search, «شرح بداية الهداية…» (playlist 408: the demo account has its
        // lessons 1–24 watched and lesson 25 left at 1:10, capture/setup_f7.mjs); its progress ring; lesson 25 opened where
        // it was left, on its video. Writes to the demo account: the speaker favourited, lesson 25's position.
        guard wanted("ios-f7-take") else { return }
        let app = launch("/ar")
        settle(app, 5)
        dismissPushInvitation(app)
        look("f7-home", app)
        markAt("open", nil)
        Thread.sleep(forTimeInterval: 3)
        step("browse", tabButton("تصفّح", in: app), hold: 3.5)
        look("f7-browse", app)
        let field = searchField(app)
        step("tap-search", field, hold: 2.2)
        typeSettled(field, "لبيب", "type-name")
        Thread.sleep(forTimeInterval: 4)
        look("f7-found", app)
        dismissKeyboard(app, "done-search")
        look("f7-found-2", app)
        step("speaker", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", "لبيب نجيب")), hold: 4.5)
        look("f7-speaker", app)
        // «تفضيل» on screen; «إضافة إلى المفضلة» to the accessibility tree
        // (a toggle: XCUITest sees a Switch)
        step("favorite", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label == %@", "إضافة إلى المفضلة")), hold: 3)
        look("f7-favorite", app)
        let lists = app.webViews.searchFields.firstMatch.exists ? app.webViews.searchFields.firstMatch : app.webViews.textFields.firstMatch
        step("tap-lists", lists, hold: 2.2)
        typeSettled(lists, "بداية", "type-list")
        Thread.sleep(forTimeInterval: 4)
        look("f7-lists", app)
        dismissKeyboard(app, "done-lists")
        look("f7-lists-2", app)
        step("course", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", "شرح بداية الهداية")), hold: 5)
        look("f7-course", app)
        locate("ring", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", "تقدمك")))
        let row = pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", "(25)"))
        if row.exists && (!row.isHittable || row.frame.maxY > 700) {
            dragPointV("scroll-list", app, x: 200, y: 700, dy: -(row.frame.minY - 430), speed: 260, hold: 2.5)
        }
        look("f7-course-2", app)
        step("lesson", row, hold: 6)
        look("f7-lesson", app)
        let video = labelled(app, "فيديو")
        if video.exists && video.isHittable { step("video", video, hold: 5) }
        look("f7-lesson-video", app)
        let play = app.webViews.buttons["Play"].firstMatch
        if play.exists && play.isHittable { step("play", play, hold: 8) }
        look("f7-playing", app)
        markAt("end", nil)
    }

    func test19F7Browse() throws {
        // feature film 7's take, reworked (owner 2026-12-07: "search for a speaker, a channel, or a playlist from the browse
        // tab"; FAQIEH_RECORD=ios-f7b-take): the app's home; تصفّح; «لبيب» typed in the speakers' search, his card;
        // «القنوات», his channel («لبيب» typed again if the field was cleared); «قوائم التشغيل», «شرح بداية الهداية» typed,
        // his course first. Nothing is opened and nothing is written to the account.
        guard wanted("ios-f7b-take") else { return }
        let app = launch("/ar")
        settle(app, 5)
        dismissPushInvitation(app)
        look("f7b-home", app)
        markAt("open", nil)
        Thread.sleep(forTimeInterval: 3)
        step("browse", tabButton("تصفّح", in: app), hold: 3.5)
        look("f7b-browse", app)
        let segment = { (label: String) -> XCUIElement in
            self.pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label == %@", label))
        }
        // the speakers
        var field = searchField(app)
        step("tap-speakers", field, hold: 2.2)
        typeSettled(field, "لبيب", "type-speaker")
        Thread.sleep(forTimeInterval: 4)
        look("f7b-speaker", app)
        dismissKeyboard(app, "done-speaker")
        look("f7b-speaker-2", app)
        locate("speaker-card", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", "لبيب نجيب")))
        Thread.sleep(forTimeInterval: 1.5)
        // the channels
        step("channels", segment("القنوات"), hold: 4)
        look("f7b-channels", app)
        field = searchField(app)
        let kept = (field.value as? String).map { $0.contains("لبيب") } ?? false
        markAt(kept ? "channel-kept" : "channel-empty", field)
        if !kept {
            step("tap-channels", field, hold: 2.2)
            typeSettled(field, "لبيب", "type-channel")
            Thread.sleep(forTimeInterval: 4)
            dismissKeyboard(app, "done-channel")
        }
        look("f7b-channel", app)
        locate("channel-card", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", "لبيب نجيب")))
        Thread.sleep(forTimeInterval: 1.5)
        // the playlists, by a title
        step("playlists", segment("قوائم التشغيل"), hold: 4)
        look("f7b-playlists", app)
        field = searchField(app)
        step("tap-playlists", field, hold: 2.2)
        if let current = field.value as? String, !current.isEmpty, current != field.placeholderValue {
            eraseSlowly(field, current.count, "erase-playlist")
            Thread.sleep(forTimeInterval: 2)
        }
        typeSettled(field, "شرح بداية الهداية", "type-playlist")
        Thread.sleep(forTimeInterval: 4)
        look("f7b-playlist", app)
        dismissKeyboard(app, "done-playlist")
        look("f7b-playlist-2", app)
        locate("playlist-card", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", "شرح بداية الهداية للإمام")))
        Thread.sleep(forTimeInterval: 3)
        markAt("end", nil)
    }

    func test20F3Resume() throws {
        // feature film 3's return to the lesson, re-recorded (FAQIEH_RECORD=ios-f3r-take): مساحتي with سامي الصقير's lesson
        // (272560) left at 48:17 (capture/setup_f7.mjs resume 272560 2897); «متابعة الاستماع»; what the app opens, watched
        // as it loads; «فيديو» (cut in the film) and ▶. Writes to the demo account: the lesson's position as it plays.
        guard wanted("ios-f3r-take") else { return }
        let app = launch("/ar")
        settle(app, 5)
        dismissPushInvitation(app)
        markAt("open", nil)
        step("myspace", tabButton("مساحتي", in: app), hold: 4)
        look("f3r-myspace", app)
        step("resume", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "متابعة")), hold: 1.5)
        for i in 0..<6 { look("f3r-load-\(i)", app); Thread.sleep(forTimeInterval: 1.5) }
        let video = labelled(app, "فيديو")
        if video.exists && video.isHittable { step("video", video, hold: 4) }
        look("f3r-video", app)
        let play = app.webViews.buttons["Play"].firstMatch
        if play.exists && play.isHittable { step("play", play, hold: 6) }
        look("f3r-playing", app)
        markAt("end", nil)
    }

    /// The app launched on a second isolated web data store that never signs in: what a visitor without an account sees.
    static let visitorSession = UUID(uuidString: "6A1F0C2E-6B1D-4E0B-9E5A-FA91E4C0D002")!
    func launchVisitor(_ path: String) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-faqieh.locale", "ar", "-faqieh.theme", "light"]
        app.launchEnvironment["FAQIEH_BASE_URL"] = origin + path
        app.launchEnvironment["FAQIEH_TEST_ISOLATED_SESSION"] = "1"
        app.launchEnvironment["FAQIEH_TEST_SESSION_ID"] = Self.visitorSession.uuidString
        app.launchEnvironment["FAQIEH_TEST_KEEP_PREFERENCES"] = "1"
        app.launch()
        waitForStartup(app)
        return app
    }

    func test21Explore811() throws {
        // feature films 8–11 (exploration, nothing written to the account): تصفّح and its speakers, a speaker's page and
        // its tabs, مساحتي and السجل, the settings, and what a visitor without an account sees
        guard wanted("x811") else { return }
        var app = launch("/ar")
        settle(app, 5)
        dismissPushInvitation(app)
        look("x8-home", app)
        selectTab("تصفّح", in: app)
        settle(app, 4)
        look("x8-browse", app)
        app.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
        look("x8-browse-2", app)
        app.terminate()
        app = launch("/ar/speakers/30")
        settle(app, 6)
        look("x8-speaker", app)
        app.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
        look("x8-speaker-2", app)
        for tab in ["المواد", "مقاطع قصيرة", "القنوات"] {
            let t = labelled(app, tab)
            if t.exists && t.isHittable { t.tap(); Thread.sleep(forTimeInterval: 4); look("x8-speaker-\(tab)", app) }
        }
        app.terminate()
        app = launch("/ar")
        settle(app, 5)
        selectTab("مساحتي", in: app)
        settle(app, 4)
        look("x10-myspace", app)
        app.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
        look("x10-myspace-2", app)
        if let history = any(app, ["عرض السجل", "السجل"]) {
            history.tap(); Thread.sleep(forTimeInterval: 5)
            look("x10-history", app)
            app.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
            look("x10-history-2", app)
        }
        app.terminate()
        app = launch("/ar/settings")
        settle(app, 5)
        look("x11-settings", app)
        app.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
        look("x11-settings-2", app)
        if let manage = any(app, ["إدارة الحساب"]) {
            manage.tap(); Thread.sleep(forTimeInterval: 5)
            look("x11-account", app)
            app.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
            look("x11-account-2", app)
            app.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 2)
            look("x11-account-3", app)
        }
        app.terminate()
        // a visitor: مساحتي, the sign-in page, a lesson's line saved without an account
        app = launchVisitor("/ar")
        settle(app, 5)
        dismissPushInvitation(app)
        look("x11-visitor-home", app)
        selectTab("مساحتي", in: app)
        settle(app, 4)
        look("x11-visitor-space", app)
        if let signIn = any(app, ["تسجيل الدخول"]) {
            signIn.tap(); Thread.sleep(forTimeInterval: 5)
            look("x11-visitor-signin", app)
            if let register = any(app, ["أنشئ حسابًا", "سجّل الآن", "إنشاء حساب", "التسجيل"]) {
                register.tap(); Thread.sleep(forTimeInterval: 5)
                look("x11-visitor-register", app)
            }
        }
        app.terminate()
        app = launchVisitor("/ar/media/1597?t=238&panel=transcript")
        settle(app, 8)
        look("x11-visitor-lesson", app)
        if let menu = any(app, ["إجراءات المقطع"]) {
            menu.tap(); Thread.sleep(forTimeInterval: 2.5)
            look("x11-visitor-menu", app)
            if let save = any(app, ["حفظ"]) { save.tap(); Thread.sleep(forTimeInterval: 4); look("x11-visitor-save", app) }
        }
        app.terminate()
    }

    /// The video's ▶ (YouTube's embed labels it in the page's language: «تشغيل الفيديو»).
    func playButton(_ app: XCUIApplication) -> XCUIElement {
        pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label IN %@", ["Play", "تشغيل", "تشغيل الفيديو"]))
    }

    /// "<media id>:<seconds>" → the lesson's page studying from that time (passed this way: run.sh's ssh line cannot carry «&»).
    func studyPath(_ spec: String) -> String {
        let parts = spec.split(separator: ":")
        return "/ar/media/\(parts.first ?? "")?t=\(parts.count > 1 ? String(parts[1]) : "0")&panel=transcript"
    }

    /// The ⋮ of the transcript line at `time` («إجراءات المقطع 4:14»), brought on screen if needed.
    func lineMenu(_ app: XCUIApplication, _ time: String) -> XCUIElement {
        pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label == %@", "إجراءات المقطع \(time)"))
    }

    func test22F11Visitor() throws {
        // feature film 11, the visitor's part (FAQIEH_RECORD=ios-f11v-take; FAQIEH_M_MEDIA = the lesson's path,
        // FAQIEH_M_TAG = the line's time): a second, never signed-in web store; the lesson on its video, played; the
        // line's ⋮; «حفظ»; what the app asks for (the sign-in sheet: Google's and Apple's buttons located, not tapped)
        guard wanted("ios-f11v-take") else { return }
        let path = studyPath(environment["FAQIEH_M_MEDIA"] ?? ""), time = environment["FAQIEH_M_TAG"] ?? ""
        let app = launchVisitor(path)
        settle(app, 6)
        dismissPushInvitation(app)
        chooseVideo(app)
        settle(app, 6)
        look("f11v-open", app)
        markAt("open", nil)
        let play = playButton(app)
        if play.exists && play.isHittable { step("play", play, hold: 7) }
        look("f11v-playing", app)
        step("menu", lineMenu(app, time), hold: 2.5)
        look("f11v-menu", app)
        step("save", pick(app.webViews.buttons, NSPredicate(format: "label BEGINSWITH %@", "إضافة إشارة مرجعية")), hold: 4.5)
        look("f11v-after-save", app)
        locate("google", pick(app.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", "جوجل")))
        locate("apple", pick(app.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", "Apple")))
        Thread.sleep(forTimeInterval: 4)
        look("f11v-signin", app)
        markAt("end", nil)
    }

    func test23F11Account() throws {
        // feature film 11, signed in (FAQIEH_RECORD=ios-f11a-take; same lesson and line): the lesson on its video, played;
        // the line's ⋮, «حفظ» (the bookmark is written to the demo account); he goes on; مساحتي; the settings;
        // «إدارة الحساب»; down to «حذف الحساب» (located, never tapped)
        guard wanted("ios-f11a-take") else { return }
        let path = studyPath(environment["FAQIEH_M_MEDIA"] ?? ""), time = environment["FAQIEH_M_TAG"] ?? ""
        let app = launch(path)
        settle(app, 6)
        dismissPushInvitation(app)
        chooseVideo(app)
        settle(app, 6)
        look("f11a-open", app)
        markAt("open", nil)
        let play = playButton(app)
        if play.exists && play.isHittable { step("play", play, hold: 7) }
        step("menu", lineMenu(app, time), hold: 2.5)
        look("f11a-menu", app)
        // signed in, «حفظ» is a menu item (a form), not a button
        step("save", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "إضافة إشارة مرجعية")), hold: 7)
        look("f11a-saved", app)
        step("myspace", tabButton("مساحتي", in: app), hold: 4.5)
        look("f11a-myspace", app)
        step("settings", app.navigationBars.buttons["app-settings"].firstMatch, hold: 4)
        look("f11a-settings", app)
        step("account", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "إدارة الحساب")), hold: 5)
        look("f11a-account", app)
        let delete = pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label == %@", "حذف الحساب"), lowest: true)
        var tries = 0
        while (!delete.isHittable || delete.frame.maxY > 700) && tries < 8 {
            dragPointV("scroll-\(tries)", app, x: 200, y: 640, dy: -300, speed: 300, hold: 2)
            tries += 1
        }
        // the section's title up near the top, so its red button is clear of the tab bar
        let title = pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label == %@", "حذف الحساب"))
        if title.exists && title.frame.minY > 420 {
            dragPointV("scroll-last", app, x: 200, y: 640, dy: -(title.frame.minY - 300), speed: 260, hold: 2.5)
        }
        look("f11a-delete", app)
        locate("delete-title", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label == %@", "حذف الحساب")))
        locate("delete-button", delete)
        Thread.sleep(forTimeInterval: 3)
        markAt("end", nil)
    }

    func test24F10History() throws {
        // feature film 10 (FAQIEH_RECORD=ios-f10-take; FAQIEH_M_TAG = a few words of the lesson to open, FAQIEH_M_MEDIA =
        // a few words of the entry to delete): the app's home; مساحتي; «السجل»; the list read down to «أمس»; an entry
        // deleted (its trash, the confirmation); the lesson opened from its entry, on its video, played
        guard wanted("ios-f10-take") else { return }
        // (spaces come as "_"; the lesson is found by its title's first words: its card also links its playlist, whose
        // name can hold the same word, and a tap on the card's middle opened the playlist once)
        let lesson = (environment["FAQIEH_M_TAG"] ?? "").replacingOccurrences(of: "_", with: " "), gone = (environment["FAQIEH_M_MEDIA"] ?? "").replacingOccurrences(of: "_", with: " ")
        let app = launch("/ar")
        settle(app, 5)
        dismissPushInvitation(app)
        markAt("open", nil)
        Thread.sleep(forTimeInterval: 2.5)
        step("myspace", tabButton("مساحتي", in: app), hold: 4)
        look("f10-myspace", app)
        step("history", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "السجل")), hold: 4.5)
        look("f10-history", app)
        // the entry to delete: its card's trash
        let card = pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", gone))
        locate("gone-card", card)
        let trashes = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "حذف من السجل")).allElementsBoundByIndex.filter { $0.exists && $0.isHittable }
        let trash = trashes.min { abs($0.frame.midY - card.frame.midY) < abs($1.frame.midY - card.frame.midY) }
        if let trash { step("trash", trash, hold: 2.5) }
        look("f10-confirm", app)
        // the page's own sheet (since faqieh-web-app#591): its red «حذف من السجل» across the bottom, below every row's trash
        // of the same label (the iOS alert's «Cancel»/«OK» before it)
        let sheetButtons = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "حذف من السجل")).allElementsBoundByIndex.filter { $0.exists && $0.frame.width > 100 }
        if let confirm = sheetButtons.max(by: { $0.frame.minY < $1.frame.minY }) {
            locate("sheet-confirm", confirm)
            step("confirm", confirm, hold: 3)
        }
        look("f10-deleted", app)
        let entry = pick(app.webViews.links, NSPredicate(format: "label BEGINSWITH %@", lesson))
        if entry.exists && (!entry.isHittable || entry.frame.maxY > 700) {
            dragPointV("scroll-list", app, x: 200, y: 640, dy: -(entry.frame.minY - 380), speed: 260, hold: 2.5)
        }
        look("f10-found", app)
        locate("yesterday", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label == %@", "أمس")))
        step("lesson", entry, hold: 6)
        look("f10-lesson", app)
        let video = labelled(app, "فيديو")
        if video.exists && video.isHittable { step("video", video, hold: 5) }
        let play = playButton(app)
        if play.exists && play.isHittable { step("play", play, hold: 8) }
        look("f10-playing", app)
        markAt("end", nil)
    }

    func test25F9Phone() throws {
        // feature film 9's phone (FAQIEH_RECORD=ios-f9-take; FAQIEH_M_TAG = a few words of the lesson's title,
        // FAQIEH_M_MEDIA = a few words of the note written on the computer): the app's home; مساحتي, the lesson where the
        // computer left it (its card's «2:00 من 58:00»); «متابعة الاستماع»: the lesson on its audio, played on from there
        // (its clock); «ابدأ الدراسة»; «أدوات الدرس»; «الملاحظات»: the note written on the computer, on its line's time.
        // (2026-12-09: the film's line names «ابدأ الدراسة» and «أدوات الدرس»; the watching page has no tools button.)
        guard wanted("ios-f9-take") else { return }
        let title = (environment["FAQIEH_M_TAG"] ?? "").replacingOccurrences(of: "_", with: " "), note = (environment["FAQIEH_M_MEDIA"] ?? "").replacingOccurrences(of: "_", with: " ")
        let app = launch("/ar")
        settle(app, 5)
        dismissPushInvitation(app)
        markAt("open", nil)
        Thread.sleep(forTimeInterval: 2.5)
        step("myspace", tabButton("مساحتي", in: app), hold: 4.5)
        look("f9-myspace", app)
        locate("resume-card", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", title)))
        Thread.sleep(forTimeInterval: 2)
        step("resume", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "متابعة")), hold: 6)
        look("f9-resumed", app)
        let play = playButton(app)
        if play.exists && play.isHittable { step("play", play, hold: 7) }
        look("f9-playing", app)
        step("start-study", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "ابدأ الدراسة")), hold: 6)
        look("f9-study", app)
        step("tools", labelled(app, "أدوات الدرس"), hold: 3)
        look("f9-tools", app)
        step("notes", labelled(app, "الملاحظات"), hold: 4)
        look("f9-notes", app)
        locate("note", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", note)))
        Thread.sleep(forTimeInterval: 3)
        markAt("end", nil)
    }

    func test26F8Take() throws {
        // feature film 8's take (FAQIEH_RECORD=ios-f8-take; FAQIEH_M_TAG = the name typed, one word; FAQIEH_M_MEDIA = a
        // word of the lesson to open from his «المواد»): تصفّح (chosen before the take's first step); his name typed in the
        // speakers' search; his card's heart (written to the demo account: the speaker favourited); the search emptied, the
        // list again with his card first; his page; «المواد», «مقاطع قصيرة», «المواد»; one of his lessons on its video
        guard wanted("ios-f8-take") else { return }
        // (spaces come as "_": run.sh's ssh line splits on spaces)
        let name = environment["FAQIEH_M_TAG"] ?? "", lesson = (environment["FAQIEH_M_MEDIA"] ?? "").replacingOccurrences(of: "_", with: " ")
        let app = launch("/ar")
        settle(app, 5)
        dismissPushInvitation(app)
        selectTab("تصفّح", in: app)
        settle(app, 4)
        look("f8-browse", app)
        // time for the screen recorder to be running (it started ~10 s late once and missed the first steps)
        Thread.sleep(forTimeInterval: 10)
        markAt("open", nil)
        Thread.sleep(forTimeInterval: 3)
        let field = searchField(app)
        step("tap-search", field, hold: 2.2)
        typeSettled(field, name, "type-name")
        Thread.sleep(forTimeInterval: 4)
        look("f8-found", app)
        dismissKeyboard(app, "done-search")
        look("f8-found-2", app)
        locate("card-found", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", name)))
        step("heart", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label == %@", "إضافة إلى المفضلة")), hold: 3)
        look("f8-hearted", app)
        let again = searchField(app)
        // tapped just past the end of the name (its left edge, RTL): a tap in the field's middle put the caret before the
        // name, where ⌫ deletes nothing
        let typed = again.staticTexts.matching(NSPredicate(format: "label == %@", name)).firstMatch
        if typed.exists {
            let f = again.frame, x = typed.frame.minX - 4, y = f.midY
            tapPoint("tap-erase", again, dx: (x - f.minX) / f.width, dy: (y - f.minY) / f.height, hold: 2.2)
        } else {
            step("tap-erase", again, hold: 2.2)
        }
        if let current = again.value as? String, !current.isEmpty, current != again.placeholderValue {
            // the keyboard's own ⌫, a letter at a time (typeText of a delete left this field as it was)
            let del = app.keys.matching(NSPredicate(format: "label IN %@ OR identifier IN %@", ["delete", "Delete", "حذف"], ["delete", "Delete"])).firstMatch
            markAt("erase-name", again)
            for i in 0..<current.count {
                markAt("erase-name-k\(i)", again)
                if del.exists && del.isHittable { del.tap() } else { again.typeText(XCUIKeyboardKey.delete.rawValue) }
                Thread.sleep(forTimeInterval: 0.25)
            }
            markAt("erase-name-done", again)
        }
        Thread.sleep(forTimeInterval: 4)
        look("f8-erased", app)
        dismissKeyboard(app, "done-erase")
        look("f8-first", app)
        let card = pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", name))
        locate("card-first", card)
        Thread.sleep(forTimeInterval: 2)
        step("card", card, hold: 5)
        look("f8-page", app)
        locate("hours", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label ENDSWITH %@", "ساعةً")))
        step("tab-media", labelled(app, "المواد"), hold: 3.5)
        look("f8-media", app)
        step("tab-shorts", labelled(app, "مقاطع قصيرة"), hold: 3.5)
        look("f8-shorts", app)
        step("tab-media-2", labelled(app, "المواد"), hold: 3.5)
        look("f8-media-2", app)
        // his lessons searched: the lesson's word typed in «ابحث في المواد…»
        let lessons = searchField(app)
        step("tap-lessons", lessons, hold: 2.2)
        typeSettled(lessons, lesson, "type-lesson")
        Thread.sleep(forTimeInterval: 4)
        look("f8-lessons", app)
        dismissKeyboard(app, "done-lessons")
        look("f8-lessons-2", app)
        let row = pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label CONTAINS %@", lesson))
        locate("lesson-card", row)
        Thread.sleep(forTimeInterval: 1.5)
        step("lesson", row, hold: 6)
        look("f8-lesson", app)
        let video = labelled(app, "فيديو")
        if video.exists && video.isHittable { step("video", video, hold: 4) }
        look("f8-video", app)
        let play = pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label IN %@", ["Play", "تشغيل", "تشغيل الفيديو"]))
        if play.exists && play.isHittable { step("play", play, hold: 8) }
        look("f8-playing", app)
        markAt("end", nil)
    }

    func test18SpeakerSearchProbe() throws {
        // diagnosis (nothing written): the تصفّح page's speaker search, «لبيب» typed slowly, then pasted whole, then «الحويني»
        guard wanted("x7s") else { return }
        let app = launch("/ar/speakers")
        settle(app, 5)
        dismissPushInvitation(app)
        let field = searchField(app)
        field.tap(); Thread.sleep(forTimeInterval: 1.5)
        for (i, ch) in "لبيب".enumerated() {
            field.typeText(String(ch)); Thread.sleep(forTimeInterval: 2.5)
            look("x7s-k\(i)", app)
        }
        Thread.sleep(forTimeInterval: 3)
        look("x7s-slow", app)
        field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 6)); Thread.sleep(forTimeInterval: 2.5)
        field.typeText("لبيب"); Thread.sleep(forTimeInterval: 4)
        look("x7s-whole", app)
        field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 6)); Thread.sleep(forTimeInterval: 2.5)
        field.typeText("الحويني"); Thread.sleep(forTimeInterval: 4)
        look("x7s-huwaini", app)
        field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 9)); Thread.sleep(forTimeInterval: 2.5)
        field.typeText("نجيب"); Thread.sleep(forTimeInterval: 4)
        look("x7s-najib", app)
    }

    /// `element` brought on screen by slow swipes up (or down) of the page, off the take's marks (the film cuts them).
    func reveal(_ element: XCUIElement, in app: XCUIApplication, up: Bool = true) {
        var tries = 0
        while element.exists && !element.isHittable && tries < 10 {
            if up { app.swipeUp(velocity: .slow) } else { app.swipeDown(velocity: .slow) }
            Thread.sleep(forTimeInterval: 1)
            tries += 1
        }
    }

    /// A web element by its exact accessibility label, of any type (buttons, the page's own «Other» controls).
    func labelled(_ app: XCUIApplication, _ label: String) -> XCUIElement {
        let all = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).allElementsBoundByIndex
        return all.first { $0.exists && $0.isHittable } ?? all.first ?? app.webViews.descendants(matching: .any)[label].firstMatch
    }

    /// The lesson opened on its video, watching (the app opens lessons with hosted audio on the audio: «فيديو» chosen).
    func openLesson(_ path: String) -> XCUIApplication {
        let app = launch(path)
        settle(app, 5)
        dismissPushInvitation(app)
        chooseVideo(app)
        settle(app, 6)
        return app
    }

    func test12F2Take() throws {
        // feature film 2's take (FAQIEH_RECORD=ios-f2-take): سعيد الكملي's two-hour lesson (2098) watched on its video;
        // «ابدأ الدراسة»; the transcript's search; «الكنز» typed a letter at a time; the line at 1:03:29 played from its
        // time; the line's actions, «نسخ»; «أدوات الدرس», «تنزيل التفريغ» and its formats
        guard wanted("ios-f2-take") else { return }
        let app = openLesson("/ar/media/2098?t=3700")
        look("f2-watch", app)
        markAt("open", nil)
        Thread.sleep(forTimeInterval: 3)
        step("start-study", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "ابدأ الدراسة")), hold: 3.5)
        look("f2-study", app)
        step("open-search", labelled(app, "البحث في التفريغ"), hold: 2.5)
        look("f2-search", app)
        let field = searchField(app)
        if !app.keyboards.firstMatch.exists { step("tap-field", field, hold: 2.2) }
        typeSlowly(field, "الكنز", "type-word")
        Thread.sleep(forTimeInterval: 4)
        look("f2-found", app)
        // the keyboard put away with the bar's ✓ («تم»): the matching lines, each with its time
        dismissKeyboard(app, "done-search")
        look("f2-lines", app)
        // the third match sits just under the tab bar: the list nudged up by a slow drag, held so it stops with the finger
        let time = labelled(app, "تشغيل من هنا 1:03:29")
        if !time.isHittable || time.frame.maxY > 700 {
            dragPointV("scroll-lines", app, x: 200, y: 690, dy: -(time.frame.minY - 520), speed: 260, hold: 2.5)
        }
        look("f2-found-2", app)
        step("jump", time, hold: 7)
        look("f2-jumped", app)
        step("line-menu", labelled(app, "إجراءات المقطع 1:03:29"), hold: 2.5)
        look("f2-menu", app)
        step("copy", labelled(app, "نسخ"), hold: 3)
        look("f2-copied", app)
        step("tools", labelled(app, "أدوات الدرس"), hold: 2.5)
        step("download", labelled(app, "تنزيل التفريغ"), hold: 3.5)
        look("f2-formats", app)
        markAt("end", nil)
    }

    func test13F3Take() throws {
        // feature film 3's take (FAQIEH_RECORD=ios-f3-take): سامي الصقير's lesson (272560) on its video at 48:13;
        // «ابدأ الدراسة»; the sheikh's «العلم صيد والكتابة قيده» on the line at 48:17; a note on that line, typed a letter at
        // a time and saved; the line bookmarked; الكُنَّاشة from «أدوات الدرس», a summary typed and saved by itself; مساحتي;
        // «متابعة …» back to the lesson. Writes to the demo account (its note, bookmark and notebook for this lesson).
        guard wanted("ios-f3-take") else { return }
        let app = openLesson("/ar/media/272560?t=2897.1")
        look("f3-watch", app)
        markAt("open", nil)
        Thread.sleep(forTimeInterval: 3)
        step("start-study", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "ابدأ الدراسة")), hold: 8)
        look("f3-study", app)
        step("line-menu", labelled(app, "إجراءات المقطع 48:17"), hold: 2.5)
        look("f3-menu", app)
        step("add-note", labelled(app, "إضافة ملاحظة"), hold: 3)
        look("f3-note", app)
        let note = app.webViews.textViews.firstMatch
        if !app.keyboards.firstMatch.exists { step("tap-note", note, hold: 2.2) }
        typeSlowly(note, "قيّد الفوائد أوّلًا بأوّل.", "type-note")
        Thread.sleep(forTimeInterval: 2)
        look("f3-note-typed", app)
        step("save-note", labelled(app, "حفظ الملاحظة"), hold: 3.5)
        look("f3-saved", app)
        step("line-menu-2", labelled(app, "إجراءات المقطع 48:17"), hold: 2.5)
        look("f3-menu-2", app)
        step("bookmark", labelled(app, "إضافة إشارة مرجعية"), hold: 3.5)
        look("f3-bookmarked", app)
        step("tools", labelled(app, "أدوات الدرس"), hold: 2.5)
        Thread.sleep(forTimeInterval: 1)
        look("f3-tools", app)
        // «الكُنَّاشة» as the sheet labels it (fatha before shadda)
        step("notebook", labelled(app, "\u{627}\u{644}\u{643}\u{64F}\u{646}\u{64E}\u{651}\u{627}\u{634}\u{629}"), hold: 3)
        look("f3-notebook", app)
        let book = app.webViews.textViews.firstMatch
        step("tap-notebook", book, hold: 2.2)
        typeSlowly(book, "الحفظ مع التقييد، والمراجعة كل أسبوع.", "type-book")
        Thread.sleep(forTimeInterval: 5)
        look("f3-book-saved", app)
        dismissKeyboard(app, "done-book")
        step("myspace", tabButton("مساحتي", in: app), hold: 4)
        look("f3-myspace", app)
        step("resume", pick(app.webViews.descendants(matching: .any), NSPredicate(format: "label BEGINSWITH %@", "متابعة")), hold: 7)
        look("f3-resumed", app)
        markAt("end", nil)
    }

    func test14F4Take() throws {
        // feature film 4's take (FAQIEH_RECORD=ios-f4-take): عثمان الخميس's lesson (24823) on its video at 8:15;
        // «صوتيات»; played; the screen locked (the side button) and woken: the lesson on the lock screen, its controls
        guard wanted("ios-f4-take") else { return }
        let app = openLesson("/ar/media/24823?t=495")
        look("f4-watch", app)
        markAt("open", nil)
        Thread.sleep(forTimeInterval: 3)
        step("audio", labelled(app, "صوتيات"), hold: 3.5)
        look("f4-audio", app)
        let play = playButton(app)
        if play.exists { step("play", play, hold: 4) }
        look("f4-playing", app)
        markAt("lock", nil)
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        Thread.sleep(forTimeInterval: 4)
        try? shot("f4-locked")
        markAt("wake", nil)
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 4)
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        try? shot("f4-lock-screen")
        let dir = URL(fileURLWithPath: environment["FAQIEH_SHOT_DIR"] ?? NSTemporaryDirectory())
        try? springboard.debugDescription.write(to: dir.appendingPathComponent("f4-lock-screen.txt"), atomically: true, encoding: .utf8)
        // the lock screen's own controls (their labels are the system's, in the device's language)
        for (name, labels) in [("lock-back", ["Skip back", "Back 15", "Rewind", "رجوع"]), ("lock-pause", ["Pause", "إيقاف"]), ("lock-play", ["Play", "تشغيل"])] {
            let control = springboard.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@ OR label BEGINSWITH[c] %@ OR label BEGINSWITH[c] %@", labels[0], labels[1], labels.count > 2 ? labels[2] : labels[0])).firstMatch
            if control.waitForExistence(timeout: 3) && control.isHittable { step(name, control, hold: 3) }
        }
        try? shot("f4-lock-end")
        markAt("end", nil)
    }

    /// A press on the screen's point (x, y) (points) dragged to (x, y + dy) at `speed` points a second and held there
    /// (the content stops with the finger), written like dragPoint.
    func dragPointV(_ name: String, _ app: XCUIApplication, x: CGFloat, y: CGFloat, dy: CGFloat, speed: CGFloat, hold: TimeInterval) {
        let origin = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0))
        let from = origin.withOffset(CGVector(dx: x, dy: y)), to = origin.withOffset(CGVector(dx: x, dy: y + dy))
        let now = Date().timeIntervalSince1970
        let lines = String(format: "%@\t%.3f\t%.1f %.1f 2.0 2.0\n%@-to\t%.3f\t%.1f %.1f 2.0 2.0\n", name, now, x - 1, y - 1, name, now, x - 1, y + dy - 1)
        if let handle = try? FileHandle(forWritingTo: URL(fileURLWithPath: environment["FAQIEH_SHOT_DIR"] ?? NSTemporaryDirectory()).appendingPathComponent("marks.txt")) {
            handle.seekToEndOfFile(); handle.write(lines.data(using: .utf8)!); try? handle.close()
        }
        from.press(forDuration: 0.05, thenDragTo: to, withVelocity: XCUIGestureVelocity(rawValue: speed), thenHoldForDuration: 0.3)
        markAt("\(name)-done", nil)
        Thread.sleep(forTimeInterval: hold)
    }

    /// A press on the screen's point (x, y) (points) dragged to (x + dx, y) at `speed` points a second and held there
    /// (so the content stops with the finger: no fling), written as a step whose box is the starting point and
    /// "<name>-to" whose box is the end.
    func dragPoint(_ name: String, _ app: XCUIApplication, x: CGFloat, y: CGFloat, dx: CGFloat, speed: CGFloat, hold: TimeInterval) {
        let origin = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0))
        let from = origin.withOffset(CGVector(dx: x, dy: y)), to = origin.withOffset(CGVector(dx: x + dx, dy: y))
        let now = Date().timeIntervalSince1970
        let lines = String(format: "%@\t%.3f\t%.1f %.1f 2.0 2.0\n%@-to\t%.3f\t%.1f %.1f 2.0 2.0\n", name, now, x - 1, y - 1, name, now, x + dx - 1, y - 1)
        if let handle = try? FileHandle(forWritingTo: URL(fileURLWithPath: environment["FAQIEH_SHOT_DIR"] ?? NSTemporaryDirectory()).appendingPathComponent("marks.txt")) {
            handle.seekToEndOfFile(); handle.write(lines.data(using: .utf8)!); try? handle.close()
        }
        from.press(forDuration: 0.05, thenDragTo: to, withVelocity: XCUIGestureVelocity(rawValue: speed), thenHoldForDuration: 0.15)
        markAt("\(name)-done", nil)
        Thread.sleep(forTimeInterval: hold)
    }

    func test10FeatureSearchTabs() throws {
        // feature film 1's result kinds again (FAQIEH_RECORD=ios-f1n-tabs; joined to test09's take after «المواد»): the
        // search left as test09 leaves it (his name searched, the speaker filter on him, sorted by relevance; set up off
        // camera, quickly), then «المواد»; the row of kinds swiped to its end, as a person does (right to left, the later
        // kinds sit past the left edge); then each of the others tapped whole on screen
        guard wanted("ios-f1n-tabs") else { return }
        let app = launch("/ar")
        settle(app)
        dismissPushInvitation(app)
        selectTab("البحث", in: app)
        settle(app, 2)
        resetSearch(app)
        let field = searchField(app)
        app.webViews.buttons["تصفية"].firstMatch.tap()
        Thread.sleep(forTimeInterval: 2.5)
        lowest(app.webViews.buttons, "المتحدثون").tap()
        Thread.sleep(forTimeInterval: 3)
        let speaker = app.webViews.searchFields["ابحث عن متحدث…"].firstMatch
        XCTAssertTrue(speaker.waitForExistence(timeout: 10), "the speakers' field")
        speaker.tap()
        Thread.sleep(forTimeInterval: 1.5)
        speaker.typeText("الشنكيطي")
        Thread.sleep(forTimeInterval: 3.5)
        pick(app.webViews.staticTexts, NSPredicate(format: "label CONTAINS %@", "ولد أحمد الشيخ")).tap()
        Thread.sleep(forTimeInterval: 4)
        // the filters closed with their own button (test09 closes them with the order's, then picks «الأكثر صلة», the
        // order the results already have: nothing to pick here)
        pick(app.webViews.buttons, NSPredicate(format: "label CONTAINS %@", "تصفية")).tap()
        Thread.sleep(forTimeInterval: 2.5)
        field.tap()
        Thread.sleep(forTimeInterval: 2)
        field.typeText("الشنقيطي")
        Thread.sleep(forTimeInterval: 4)
        try shot("ios-f1n-tabs-name")
        let first = pick(app.webViews.buttons, NSPredicate(format: "label CONTAINS %@", "المواد"))
        step("tab-المواد", first, hold: 3)
        // the swipe: pressed on «المواد», dragged right far enough to bring «القنوات» (the last kind) to the row's start
        // margin, as the row's own end leaves it (16 points)
        let last = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", "القنوات")).firstMatch
        let row = first.frame
        let reach = last.exists ? 16 - last.frame.minX + 6 : 250
        try shot("ios-f1n-tabs-before-swipe")
        dragPoint("swipe-kinds", app, x: row.midX - 30, y: row.midY, dx: min(max(reach, 120), 262), speed: 460, hold: 2.5)
        try shot("ios-f1n-tabs-swiped")
        for tab in ["قوائم التشغيل", "المتحدثون", "القنوات"] {
            let button = pick(app.webViews.buttons, NSPredicate(format: "label CONTAINS %@", tab))
            step("tab-\(tab)", button, hold: 3)
            try shot("ios-f1n-tab2-\(tab)")
        }
        markAt("end", nil)
    }
}
