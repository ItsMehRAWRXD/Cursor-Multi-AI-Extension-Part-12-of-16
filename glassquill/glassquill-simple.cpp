#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <wininet.h>
#include <string>
#include <sstream>
#include <vector>
#include <stdexcept>

#pragma comment(lib, "user32.lib")
#pragma comment(lib, "gdi32.lib")
#pragma comment(lib, "comctl32.lib")
#pragma comment(lib, "wininet.lib")

/* ----------  OLLAMA WRAPPER  ---------- */
class OllamaWrapper {
private:
    std::string httpPost(const std::string& data) {
        HINTERNET hInternet = InternetOpenA("GlassQuill", INTERNET_OPEN_TYPE_DIRECT, NULL, NULL, 0);
        if (!hInternet) return "[net err]";
        
        HINTERNET hConnect = InternetConnectA(hInternet, "localhost", 11434, NULL, NULL, INTERNET_SERVICE_HTTP, 0, 0);
        if (!hConnect) {
            InternetCloseHandle(hInternet);
            return "[connect err]";
        }
        
        HINTERNET hRequest = HttpOpenRequestA(hConnect, "POST", "/api/generate", NULL, NULL, NULL, 0, 0);
        if (!hRequest) {
            InternetCloseHandle(hConnect);
            InternetCloseHandle(hInternet);
            return "[request err]";
        }
        
        const char* headers = "Content-Type: application/json\r\n";
        HttpSendRequestA(hRequest, headers, (DWORD)strlen(headers), (LPVOID)data.c_str(), (DWORD)data.length());
        
        std::string response;
        char buffer[4096];
        DWORD bytesRead;
        while (InternetReadFile(hRequest, buffer, sizeof(buffer), &bytesRead) && bytesRead > 0) {
            response.append(buffer, bytesRead);
        }
        
        InternetCloseHandle(hRequest);
        InternetCloseHandle(hConnect);
        InternetCloseHandle(hInternet);
        
        size_t pos = response.find("\"response\":\"");
        if (pos == std::string::npos) return response;
        pos += 12;
        size_t end = pos;
        while (end < response.length()) {
            if (response[end] == '\\') { end += 2; continue; }
            if (response[end] == '"') break;
            end++;
        }
        return response.substr(pos, end - pos);
    }
    
public:
    std::string generate(const std::string& prompt) {
        std::ostringstream json;
        json << "{\"model\":\"qwen2.5-coder:7b\",\"prompt\":\"";
        for (char c : prompt) {
            if (c == '"') json << "\\\"";
            else if (c == '\\') json << "\\\\";
            else if (c == '\n') json << "\\n";
            else json << c;
        }
        json << "\",\"stream\":false}";
        return httpPost(json.str());
    }
};

static OllamaWrapper gOllama;
static bool gAIThinking = false;

/* ----  INLINE JSON PARSER  ---- */
namespace jsn {
    inline std::string unquote(const std::string& s) {
        size_t a = s.find('"'), b = s.rfind('"');
        return (a != b) ? s.substr(a + 1, b - a - 1) : s;
    }
    struct node {
        std::string raw;
        node() = default;
        node(const std::string& r) : raw(r) {}
        node at(const std::string& k) const {
            size_t p = raw.find("\"" + k + "\"");
            if (p == std::string::npos) throw std::runtime_error("key");
            p = raw.find(':', p);
            size_t q = raw.find_first_of(",}]", p);
            return node(raw.substr(p + 1, q - p - 1));
        }
        std::string get_str() const { return unquote(raw); }
        void each_action(void (*fn)(const node&)) const {
            size_t pos = 0;
            while ((pos = raw.find("{", pos)) != std::string::npos) {
                size_t end = raw.find("}", pos);
                if (end == std::string::npos) break;
                fn(node(raw.substr(pos, end - pos + 1)));
                pos = end;
            }
        }
    };
    inline node parse(const std::string& s) { return node(s); }
}

static HWND g_hEdit = nullptr;
static HWND g_hMain = nullptr;
static WNDPROC g_OldEditProc = nullptr;

static LRESULT CALLBACK EditSubclassProc(HWND hWnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    if (msg == WM_KEYDOWN && wParam == VK_SPACE && (GetKeyState(VK_CONTROL) & 0x8000)) {
        if (gAIThinking) return 0;
        gAIThinking = true;
        SetWindowTextA(g_hMain, "GlassQuill - AI working...");

        int len = GetWindowTextLengthA(g_hEdit);
        std::string utf8(len + 1, '\0');
        GetWindowTextA(g_hEdit, &utf8[0], len + 1);
        utf8.resize(len);

        std::string prompt =
            "AGENT TASK: read the code below and implement whatever is missing. "
            "Reply with JSON actions only:\n"
            "{\"actions\":["
            "{\"type\":\"write_file\",\"path\":\"current\",\"content\":\"...\"},"
            "{\"type\":\"run_command\",\"cmd\":\"...\"}"
            "]}\n\n"
            "---- CODE START ----\n" + utf8 + "\n---- CODE END ----";

        std::string resp = gOllama.generate(prompt);

        size_t j0 = resp.find('{');
        size_t j1 = resp.rfind('}');
        if (j0 != std::string::npos && j1 != std::string::npos && j1 > j0) try {
            jsn::node plan = jsn::parse(resp.substr(j0, j1 - j0 + 1));
            plan.at("actions").each_action([](const jsn::node& act) {
                std::string type = act.at("type").get_str();
                if (type == "write_file") {
                    std::string content = act.at("content").get_str();
                    SetWindowTextA(g_hEdit, content.c_str());
                }
                else if (type == "run_command") {
                    WinExec(act.at("cmd").get_str().c_str(), SW_HIDE);
                }
            });
        } catch (...) { }

        gAIThinking = false;
        SetWindowTextA(g_hMain, "GlassQuill");
        return 0;
    }
    return CallWindowProc(g_OldEditProc, hWnd, msg, wParam, lParam);
}

static LRESULT CALLBACK WndProc(HWND hWnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
    case WM_CREATE:
        g_hMain = hWnd;
        g_hEdit = CreateWindowExA(0, "EDIT", "",
            WS_CHILD | WS_VISIBLE | WS_VSCROLL | ES_LEFT | ES_MULTILINE | ES_AUTOVSCROLL | ES_WANTRETURN,
            10, 10, 760, 560, hWnd, NULL, GetModuleHandle(NULL), NULL);
        SendMessage(g_hEdit, WM_SETFONT, (WPARAM)GetStockObject(DEFAULT_GUI_FONT), TRUE);
        g_OldEditProc = (WNDPROC)SetWindowLongPtrA(g_hEdit, GWLP_WNDPROC, (LONG_PTR)EditSubclassProc);
        return 0;

    case WM_SIZE: {
        int w = LOWORD(lParam);
        int h = HIWORD(lParam);
        SetWindowPos(g_hEdit, NULL, 10, 10, w - 20, h - 20, SWP_NOZORDER);
        return 0;
    }

    case WM_COMMAND:
        return 0;

    case WM_DESTROY:
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcA(hWnd, msg, wParam, lParam);
}

int WINAPI WinMain(HINSTANCE hInst, HINSTANCE, LPSTR, int nShow) {
    // Auto-start AI server
    STARTUPINFOA si = {sizeof(si)};
    PROCESS_INFORMATION pi;
    si.dwFlags = STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    CreateProcessA(NULL, (LPSTR)"cmd /c cd D:\\cursor-multi-ai-extension && node server.js", 
                   NULL, NULL, FALSE, CREATE_NEW_CONSOLE, NULL, NULL, &si, &pi);
    Sleep(2000);
    
    WNDCLASSA wc = {0};
    wc.lpfnWndProc = WndProc;
    wc.hInstance = hInst;
    wc.hCursor = LoadCursor(NULL, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)(COLOR_WINDOW + 1);
    wc.lpszClassName = "GlassQuillSimple";
    RegisterClassA(&wc);

    HWND hWnd = CreateWindowExA(WS_EX_LAYERED, wc.lpszClassName, "GlassQuill",
        WS_OVERLAPPEDWINDOW, 100, 100, 800, 600, NULL, NULL, hInst, NULL);
    
    SetLayeredWindowAttributes(hWnd, 0, 230, LWA_ALPHA);
    ShowWindow(hWnd, nShow);
    UpdateWindow(hWnd);

    MSG msg;
    while (GetMessage(&msg, NULL, 0, 0)) {
        TranslateMessage(&msg);
        DispatchMessage(&msg);
    }
    TerminateProcess(pi.hProcess, 0);
    CloseHandle(pi.hProcess);
    CloseHandle(pi.hThread);
    return (int)msg.wParam;
}
