#pragma once
#include <windows.h>
#include <gl/GL.h>
#include <string>
#include <vector>

struct Color { float r, g, b, a; };
struct Point { float x, y; };
struct Rect { float x, y, w, h; };

class GraphicsWrapper {
private:
    HDC hdc;
    HGLRC hglrc;
    int width, height;
    
public:
    bool init(HWND hwnd);
    void cleanup();
    void beginFrame();
    void endFrame();
    
    // Core drawing functions
    void drawRect(const Rect& rect, const Color& color);
    void drawText(const std::string& text, const Point& pos, const Color& color);
    void drawLine(const Point& start, const Point& end, const Color& color);
    
    // Text editor specific
    void drawCursor(const Point& pos, float height, const Color& color);
    void highlightLine(int line, float lineHeight, const Color& color);
    void drawSelection(const Rect& rect, const Color& color);
    
    void setViewport(int w, int h);
    
    // Display functions
    void display();
    void setup_left_view_projection();
    void setup_right_view_projection();
    void render_left_view();
    void render_right_view();
    
    // Layer opacity controls
    void render_with_layers();
    void set_background_opacity(float opacity);
    void set_text_opacity(float opacity);
    void set_selection_opacity(float opacity);
    
private:
    int current_line = -1;
    float line_height = 20.0f;
    bool selection_active = false;
    Rect selection_rect;
    Point cursor_pos;
    bool cursor_visible = true;
    std::vector<struct {std::string text; Point pos;}> text_lines;
};