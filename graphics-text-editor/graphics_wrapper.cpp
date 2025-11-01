#include "graphics_wrapper.h"
#include <gl/glu.h>

bool GraphicsWrapper::init(HWND hwnd) {
    hdc = GetDC(hwnd);
    
    PIXELFORMATDESCRIPTOR pfd = {
        sizeof(PIXELFORMATDESCRIPTOR), 1,
        PFD_DRAW_TO_WINDOW | PFD_SUPPORT_OPENGL | PFD_DOUBLEBUFFER,
        PFD_TYPE_RGBA, 32, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 16, 0, 0,
        PFD_MAIN_PLANE, 0, 0, 0, 0
    };
    
    int format = ChoosePixelFormat(hdc, &pfd);
    SetPixelFormat(hdc, format, &pfd);
    
    hglrc = wglCreateContext(hdc);
    wglMakeCurrent(hdc, hglrc);
    
    glEnable(GL_BLEND);
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
    
    return true;
}

void GraphicsWrapper::cleanup() {
    wglMakeCurrent(NULL, NULL);
    wglDeleteContext(hglrc);
    ReleaseDC(GetActiveWindow(), hdc);
}

void GraphicsWrapper::beginFrame() {
    glClear(GL_COLOR_BUFFER_BIT);
    glLoadIdentity();
}

void GraphicsWrapper::endFrame() {
    SwapBuffers(hdc);
}

void GraphicsWrapper::drawRect(const Rect& rect, const Color& color) {
    glColor4f(color.r, color.g, color.b, color.a);
    glBegin(GL_QUADS);
    glVertex2f(rect.x, rect.y);
    glVertex2f(rect.x + rect.w, rect.y);
    glVertex2f(rect.x + rect.w, rect.y + rect.h);
    glVertex2f(rect.x, rect.y + rect.h);
    glEnd();
}

void GraphicsWrapper::drawText(const std::string& text, const Point& pos, const Color& color) {
    glColor4f(color.r, color.g, color.b, color.a);
    glRasterPos2f(pos.x, pos.y);
    for (char c : text) {
        glutBitmapCharacter(GLUT_BITMAP_9_BY_15, c);
    }
}

void GraphicsWrapper::drawLine(const Point& start, const Point& end, const Color& color) {
    glColor4f(color.r, color.g, color.b, color.a);
    glBegin(GL_LINES);
    glVertex2f(start.x, start.y);
    glVertex2f(end.x, end.y);
    glEnd();
}

void GraphicsWrapper::drawCursor(const Point& pos, float height, const Color& color) {
    drawLine({pos.x, pos.y}, {pos.x, pos.y + height}, color);
}

void GraphicsWrapper::highlightLine(int line, float lineHeight, const Color& color) {
    Rect rect = {0, line * lineHeight, (float)width, lineHeight};
    drawRect(rect, color);
}

void GraphicsWrapper::drawSelection(const Rect& rect, const Color& color) {
    drawRect(rect, color);
}

void GraphicsWrapper::setViewport(int w, int h) {
    width = w; height = h;
    glViewport(0, 0, w, h);
    glMatrixMode(GL_PROJECTION);
    glLoadIdentity();
    gluOrtho2D(0, w, h, 0);
    glMatrixMode(GL_MODELVIEW);
}