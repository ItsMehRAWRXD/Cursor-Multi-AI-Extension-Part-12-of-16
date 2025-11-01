#pragma once

#include "native_ide.h"

class IDEApplication;

namespace NativeIDE {

enum class StartupResult {
    OK,
    CANCEL,
    ERROR
};

class StartupDialog {
public:
    StartupDialog(IDEApplication* app);
    ~StartupDialog();
    
    INT_PTR Show(HWND hParent = nullptr);
    
private:
    IDEApplication* m_app;
    HWND m_hDlg;
    
    // Selected action
    enum class StartupAction {
        None,
        OpenProject,
        CloneRepository, 
        OpenFolder,
        CreateNewProject,
        ContinueEmpty
    };
    
    StartupAction m_selectedAction = StartupAction::None;
    std::wstring m_selectedPath;
    std::string m_repositoryUrl;
    std::string m_projectTemplate;
    
public:
    explicit StartupDialog(IDEApplication* app);
    ~StartupDialog();
    
    INT_PTR Show(HWND hParent = nullptr);
    
private:
    static INT_PTR CALLBACK DialogProc(HWND hDlg, UINT uMsg, WPARAM wParam, LPARAM lParam);
    INT_PTR HandleMessage(UINT uMsg, WPARAM wParam, LPARAM lParam);
    
    void OnInitDialog();
    void OnCommand(WPARAM wParam);
    void OnOpenProject();
    void OnCloneRepository();
    void OnOpenFolder();
    void OnCreateNewProject();
    void OnContinueEmpty();
    
    bool ExecuteSelectedAction();
    
    void SetupRecentProjects();
    void SetupProjectTemplates();
    void UpdateUI();
};

} // namespace NativeIDE