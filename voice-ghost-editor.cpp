#include <windows.h>
#include <gl/gl.h>
#include <sapi.h>
#include <sphelper.h>
#include <commctrl.h>
#include <string>
#include <vector>
#include <cmath>

#pragma comment(lib, "opengl32.lib")
#pragma comment(lib, "sapi.lib")
#pragma comment(lib, "comctl32.lib")

class VoiceGhostEditor {
private:
    HWND hwnd, hOpacity, hBrightness, hDepth, hGlow;
    HDC hdc;
    HGLRC hrc;
    std::vector<std::wstring> buffer;
    int cx = 0, cy = 0;
    float time = 0;
    
    // Voice components
    ISpVoice* voice;
    ISpRecoGrammar* grammar;
    ISpRecoContext* recoContext;
    
    // Visual controls
    float opacity = 0.3f;
    float brightness = 1.0f;
    float textDepth = 0.02f;
    float glowIntensity = 0.5f;
    float hue = 0.0f;
    bool voiceMode = false;
    
public:
    void Init(HWND window) {
        hwnd = window;
        
        // Transparent window
        SetWindowLong(hwnd, GWL_EXSTYLE, GetWindowLong(hwnd, GWL_EXSTYLE) | WS_EX_LAYERED);
        SetLayeredWindowAttributes(hwnd, 0, (BYTE)(opacity * 255), LWA_ALPHA);
        
        // OpenGL setup
        hdc = GetDC(hwnd);
        PIXELFORMATDESCRIPTOR pfd = {sizeof(PIXELFORMATDESCRIPTOR), 1, PFD_DRAW_TO_WINDOW | PFD_SUPPORT_OPENGL | PFD_DOUBLEBUFFER, PFD_TYPE_RGBA, 32};
        SetPixelFormat(hdc, ChoosePixelFormat(hdc, &pfd), &pfd);
        hrc = wglCreateContext(hdc);
        wglMakeCurrent(hdc, hrc);
        
        glEnable(GL_BLEND);
        glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
        glEnable(GL_DEPTH_TEST);
        
        InitVoice();
        CreateControls();
        
        buffer.push_back(L"// Voice Ghost Editor");
        buffer.push_back(L"// F2: Toggle voice input");
        buffer.push_back(L"// F3: Read text aloud");
        buffer.push_back(L"// Say 'new line' for enter");
        buffer.push_back(L"");
    }
    
    void InitVoice() {
        CoInitialize(NULL);
        
        // Text-to-speech
        CoCreateInstance(CLSID_SpVoice, NULL, CLSCTX_ALL, IID_ISpVoice, (void**)&voice);
        
        // Speech recognition
        ISpRecognizer* recognizer;
        CoCreateInstance(CLSID_SpSharedRecognizer, NULL, CLSCTX_ALL, IID_ISpRecognizer, (void**)&recognizer);
        recognizer->CreateRecoContext(&recoContext);
        
        // Create grammar for voice commands
        recoContext->CreateGrammar(0, &grammar);
        grammar->LoadDictation(NULL, SPLO_STATIC);
        grammar->SetDictationState(SPRS_INACTIVE);
    }
    
    void CreateControls() {
        // Opacity slider
        CreateWindow(L"STATIC", L"Opacity", WS_CHILD | WS_VISIBLE, 10, 10, 60, 20, hwnd, NULL, NULL, NULL);
        hOpacity = CreateWindow(TRACKBAR_CLASS, L"", WS_CHILD | WS_VISIBLE | TBS_HORZ, 80, 10, 120, 30, hwnd, (HMENU)1001, NULL, NULL);
        SendMessage(hOpacity, TBM_SETRANGE, TRUE, MAKELONG(0, 100));
        SendMessage(hOpacity, TBM_SETPOS, TRUE, (LONG)(opacity * 100));
        
        // Brightness slider
        CreateWindow(L"STATIC", L"Brightness", WS_CHILD | WS_VISIBLE, 220, 10, 70, 20, hwnd, NULL, NULL, NULL);
        hBrightness = CreateWindow(TRACKBAR_CLASS, L"", WS_CHILD | WS_VISIBLE | TBS_HORZ, 300, 10, 120, 30, hwnd, (HMENU)1002, NULL, NULL);
        SendMessage(hBrightness, TBM_SETRANGE, TRUE, MAKELONG(0, 200));
        SendMessage(hBrightness, TBM_SETPOS, TRUE, (LONG)(brightness * 100));
        
        // 3D Depth slider
        CreateWindow(L"STATIC", L"3D Depth", WS_CHILD | WS_VISIBLE, 440, 10, 60, 20, hwnd, NULL, NULL, NULL);
        hDepth = CreateWindow(TRACKBAR_CLASS, L"", WS_CHILD | WS_VISIBLE | TBS_HORZ, 510, 10, 120, 30, hwnd, (HMENU)1003, NULL, NULL);
        SendMessage(hDepth, TBM_SETRANGE, TRUE, MAKELONG(0, 100));
        SendMessage(hDepth, TBM_SETPOS, TRUE, (LONG)(textDepth * 1000));
        
        // Glow slider
        CreateWindow(L"STATIC", L"Glow", WS_CHILD | WS_VISIBLE, 650, 10, 40, 20, hwnd, NULL, NULL, NULL);
        hGlow = CreateWindow(TRACKBAR_CLASS, L"", WS_CHILD | WS_VISIBLE | TBS_HORZ, 700, 10, 120, 30, hwnd, (HMENU)1004, NULL, NULL);
        SendMessage(hGlow, TBM_SETRANGE, TRUE, MAKELONG(0, 100));
        SendMessage(hGlow, TBM_SETPOS, TRUE, (LONG)(glowIntensity * 100));
        
        // Voice status
        CreateWindow(L"STATIC", L"Voice: OFF", WS_CHILD | WS_VISIBLE, 840, 15, 80, 20, hwnd, (HMENU)2001, NULL, NULL);
    }
    
    void OnSlider(int id) {
        switch(id) {
            case 1001:
                opacity = SendMessage(hOpacity, TBM_GETPOS, 0, 0) / 100.0f;
                SetLayeredWindowAttributes(hwnd, 0, (BYTE)(opacity * 255), LWA_ALPHA);
                break;
            case 1002:
                brightness = SendMessage(hBrightness, TBM_GETPOS, 0, 0) / 100.0f;
                break;
            case 1003:
                textDepth = SendMessage(hDepth, TBM_GETPOS, 0, 0) / 1000.0f;
                break;
            case 1004:
                glowIntensity = SendMessage(hGlow, TBM_GETPOS, 0, 0) / 100.0f;
                break;
        }
    }
    
    void ToggleVoiceInput() {
        voiceMode = !voiceMode;
        
        if (voiceMode) {
            grammar->SetDictationState(SPRS_ACTIVE);
            SetWindowText(GetDlgItem(hwnd, 2001), L"Voice: ON");
            if (voice) voice->Speak(L"Voice input activated", SPF_ASYNC, NULL);
        } else {
            grammar->SetDictationState(SPRS_INACTIVE);
            SetWindowText(GetDlgItem(hwnd, 2001), L"Voice: OFF");
            if (voice) voice->Speak(L"Voice input deactivated", SPF_ASYNC, NULL);
        }
    }
    
    void ReadTextAloud() {
        if (!voice) return;
        
        std::wstring fullText;
        for (const auto& line : buffer) {
            fullText += line + L" ";
        }
        
        if (!fullText.empty()) {
            voice->Speak(fullText.c_str(), SPF_ASYNC, NULL);
        }
    }
    
    void ProcessVoiceInput() {
        if (!voiceMode || !recoContext) return;
        
        SPEVENT event;
        while (recoContext->GetEvents(1, &event, NULL) == S_OK) {
            if (event.eEventId == SPEI_RECOGNITION) {
                ISpRecoResult* result = (ISpRecoResult*)event.lParam;
                WCHAR* text;
                
                if (SUCCEEDED(result->GetText(SP_GETWHOLEPHRASE, SP_GETWHOLEPHRASE, TRUE, &text, NULL))) {
                    std::wstring voiceText = text;
                    
                    // Process voice commands
                    if (voiceText.find(L"new line") != std::wstring::npos) {
                        buffer.insert(buffer.begin() + cy + 1, L"");
                        cy++; cx = 0;
                    } else if (voiceText.find(L"delete") != std::wstring::npos) {
                        if (cx > 0) {
                            buffer[cy].erase(cx - 1, 1);
                            cx--;
                        }
                    } else if (voiceText.find(L"clear all") != std::wstring::npos) {
                        buffer.clear();
                        buffer.push_back(L"");
                        cx = cy = 0;
                    } else {
                        // Insert recognized text
                        buffer[cy].insert(cx, voiceText);
                        cx += voiceText.length();
                    }
                    
                    CoTaskMemFree(text);
                }
                result->Release();
            }
        }
    }
    
    void Render() {
        time += 0.016f;
        ProcessVoiceInput();
        
        // Clear with transparency
        glClearColor(0.0f, 0.0f, 0.0f, 0.0f);
        glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);
        
        // Voice visualization
        if (voiceMode) {
            RenderVoiceWaves();
        }
        
        // Render 3D text with glow
        for (int y = 0; y < buffer.size(); y++) {
            for (int x = 0; x < buffer[y].length(); x++) {
                wchar_t c = buffer[y][x];
                float posX = x * 0.025f - 0.95f;
                float posY = 0.7f - y * 0.06f;
                
                Render3DChar(c, posX, posY);
            }
        }
        
        // Glowing cursor
        RenderGlowCursor();
        
        SwapBuffers(hdc);
    }
    
    void RenderVoiceWaves() {
        // Animated voice input visualization
        glColor4f(0.0f, 1.0f, 0.5f, 0.3f);
        glBegin(GL_LINE_STRIP);
        for (int i = 0; i < 100; i++) {
            float x = (i / 50.0f) - 1.0f;
            float y = sin(time * 10 + i * 0.2f) * 0.1f + 0.85f;
            glVertex2f(x, y);
        }
        glEnd();
    }
    
    void Render3DChar(wchar_t c, float x, float y) {
        // Dynamic color based on voice activity
        float voiceBoost = voiceMode ? 1.5f : 1.0f;
        float r = (sin(hue + time * 0.5f) + 1) * 0.5f * brightness * voiceBoost;
        float g = (sin(hue + time * 0.5f + 2) + 1) * 0.5f * brightness * voiceBoost;
        float b = (sin(hue + time * 0.5f + 4) + 1) * 0.5f * brightness * voiceBoost;
        
        // Multi-layer glow
        for (int layer = 0; layer < 3; layer++) {
            float layerAlpha = glowIntensity * (1.0f - layer * 0.3f);
            glColor4f(r, g, b, layerAlpha);
            glPointSize(3 + layer);
            
            // 3D character rendering
            for (int depth = 0; depth < (int)(textDepth * 50); depth++) {
                float z = depth * 0.002f;
                
                glBegin(GL_POINTS);
                if (c >= L'A' && c <= L'Z') {
                    for (int i = 0; i < 5; i++) {
                        for (int j = 0; j < 3; j++) {
                            glVertex3f(x + j * 0.003f, y - i * 0.008f, z);
                        }
                    }
                } else {
                    glVertex3f(x, y, z);
                    glVertex3f(x + 0.008f, y, z);
                    glVertex3f(x, y - 0.02f, z);
                    glVertex3f(x + 0.008f, y - 0.02f, z);
                }
                glEnd();
            }
        }
    }
    
    void RenderGlowCursor() {
        float pulse = (sin(time * 6) + 1) * 0.5f;
        float cursorX = cx * 0.025f - 0.95f;
        float cursorY = 0.7f - cy * 0.06f;
        
        // Voice-reactive cursor
        float voiceGlow = voiceMode ? pulse * 2 : pulse;
        
        glColor4f(brightness, brightness * 1.2f, brightness, voiceGlow * glowIntensity);
        glLineWidth(3);
        
        glBegin(GL_LINES);
        glVertex3f(cursorX, cursorY, 0);
        glVertex3f(cursorX, cursorY - 0.05f, textDepth);
        glEnd();
    }
    
    void OnChar(wchar_t c) {
        if (c == L'\r') {
            buffer.insert(buffer.begin() + cy + 1, L"");
            cy++; cx = 0;
        } else if (c == L'\b') {
            if (cx > 0) {
                buffer[cy].erase(cx - 1, 1);
                cx--;
            }
        } else if (c >= 32) {
            buffer[cy].insert(cx, 1, c);
            cx++;
            
            // Voice feedback
            if (voice) {
                std::wstring speak = L"";
                speak += c;
                voice->Speak(speak.c_str(), SPF_ASYNC, NULL);
            }
        }
    }
    
    void OnKey(int key) {
        switch(key) {
            case VK_LEFT: if (cx > 0) cx--; break;
            case VK_RIGHT: if (cx < buffer[cy].length()) cx++; break;
            case VK_UP: if (cy > 0) { cy--; cx = min(cx, (int)buffer[cy].length()); } break;
            case VK_DOWN: if (cy < buffer.size() - 1) { cy++; cx = min(cx, (int)buffer[cy].length()); } break;
            case VK_F1: hue += 0.5f; break;
            case VK_F2: ToggleVoiceInput(); break;
            case VK_F3: ReadTextAloud(); break;
        }
    }
};

VoiceGhostEditor editor;

LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch(msg) {
        case WM_CREATE: 
            InitCommonControls();
            editor.Init(hwnd); 
            SetTimer(hwnd, 1, 16, NULL); 
            return 0;
        case WM_TIMER: editor.Render(); return 0;
        case WM_CHAR: editor.OnChar((wchar_t)wParam); return 0;
        case WM_KEYDOWN: editor.OnKey(wParam); return 0;
        case WM_HSCROLL: editor.OnSlider(GetDlgCtrlID((HWND)lParam)); return 0;
        case WM_SIZE: glViewport(0, 0, LOWORD(lParam), HIWORD(lParam)); return 0;
        case WM_DESTROY: PostQuitMessage(0); return 0;
    }
    return DefWindowProc(hwnd, msg, wParam, lParam);
}

int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE, LPSTR, int nCmdShow) {
    WNDCLASS wc = {0, WndProc, 0, 0, hInstance, 0, LoadCursor(0, IDC_IBEAM), 0, 0, L"VoiceGhostEditor"};
    RegisterClass(&wc);
    
    HWND hwnd = CreateWindow(L"VoiceGhostEditor", L"🎤👻 Voice Ghost Editor - Talk & See Through", 
                            WS_OVERLAPPEDWINDOW,
                            100, 100, 1000, 800, 0, 0, hInstance, 0);
    ShowWindow(hwnd, nCmdShow);
    
    MSG msg;
    while(GetMessage(&msg, 0, 0, 0)) {
        TranslateMessage(&msg);
        DispatchMessage(&msg);
    }
    return 0;
}