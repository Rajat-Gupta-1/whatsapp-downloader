#ifndef PayloadDirectory
  #error PayloadDirectory must point to a verified prepared payload.
#endif
#ifndef OutputDirectory
  #define OutputDirectory "..\dist"
#endif
#ifndef AppVersion
  #define AppVersion "1.6.5"
#endif

#ifdef VerificationBuild
  #define DisplayName "Whatsapp downloader QA"
  #define AppIdentity "{{B642BF11-2779-4975-A934-5EF1BB82C183}"
  #define DataDirectoryName "ClientInvoiceInboxQA"
  #define UninstallRegistryKey "Software\Microsoft\Windows\CurrentVersion\Uninstall\{B642BF11-2779-4975-A934-5EF1BB82C183}_is1"
  #define OutputSuffix "-verification"
#else
  #define DisplayName "Whatsapp downloader"
  #define AppIdentity "{{D4390D54-3B13-4C44-9695-4A80755BFDB7}"
  #define DataDirectoryName "ClientInvoiceInbox"
  #define UninstallRegistryKey "Software\Microsoft\Windows\CurrentVersion\Uninstall\{D4390D54-3B13-4C44-9695-4A80755BFDB7}_is1"
  #define OutputSuffix ""
#endif

[Setup]
AppId={#AppIdentity}
AppName={#DisplayName}
AppVersion={#AppVersion}
AppVerName={#DisplayName} {#AppVersion} (test candidate)
DefaultDirName={code:DefaultProgramFolder}
UsePreviousAppDir=no
UsePreviousPrivileges=no
UsePreviousTasks=no
DefaultGroupName={#DisplayName}
PrivilegesRequired=admin
; Normal launch requests elevation and defaults to Program Files. A coordinator
; may deliberately choose the non-admin fallback with /CURRENTUSER.
PrivilegesRequiredOverridesAllowed=commandline
ArchitecturesAllowed=x64compatible and not arm64
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir={#OutputDirectory}
OutputBaseFilename=WhatsappDownloader-Setup-{#AppVersion}-x64{#OutputSuffix}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes
UninstallDisplayName={#DisplayName}
UninstallDisplayIcon={app}\public\logo.ico
SetupIconFile=..\public\logo.ico
CloseApplications=no
RestartApplications=no
SetupLogging=yes
InfoAfterFile=INSTALLATION.txt
VersionInfoVersion={#AppVersion}.0

[Tasks]
Name: "backgroundstartup"; Description: "Allow Whatsapp downloader to run silently after I sign into Windows"; Flags: unchecked
Name: "desktopicon"; Description: "Create a desktop shortcut"; Flags: unchecked

[Files]
Source: "{#PayloadDirectory}\*"; Excludes: "config\default-settings.json"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#PayloadDirectory}\config\default-settings.json"; DestDir: "{app}\config"; Flags: ignoreversion; AfterInstall: WriteStartupChoice

[Icons]
Name: "{autoprograms}\{#DisplayName}"; Filename: "{app}\InboxLauncher.exe"; WorkingDir: "{app}"; IconFilename: "{app}\public\logo.ico"
; Demo remains available deliberately through Try Demo.cmd, not a confusing default shortcut.
Name: "{autodesktop}\{#DisplayName}"; Filename: "{app}\InboxLauncher.exe"; WorkingDir: "{app}"; Tasks: desktopicon; IconFilename: "{app}\public\logo.ico"

[InstallDelete]
#ifndef VerificationBuild
Type: files; Name: "{autoprograms}\Client Invoice Inbox.lnk"
Type: files; Name: "{autoprograms}\Client Invoice Inbox Demo.lnk"
Type: files; Name: "{autodesktop}\Client Invoice Inbox.lnk"
#endif
Type: files; Name: "{autoprograms}\{#DisplayName} Demo.lnk"

[Run]
Filename: "{app}\InboxLauncher.exe"; Parameters: "--configure-startup"; Flags: runhidden waituntilterminated runasoriginaluser skipifsilent
Filename: "{app}\InboxLauncher.exe"; Description: "Start Whatsapp downloader"; Flags: shellexec postinstall nowait skipifsilent runasoriginaluser

[UninstallRun]
Filename: "{app}\InboxLauncher.exe"; Parameters: "--remove-startup"; Flags: runhidden waituntilterminated; RunOnceId: "RemoveOwnWindowsStartup"

[UninstallDelete]
Type: files; Name: "{app}\config\startup-choice.json"

[Code]
function DefaultProgramFolder(Param: String): String;
begin
  if IsAdminInstallMode then Result := ExpandConstant('{commonpf64}\{#DisplayName}')
  else Result := ExpandConstant('{localappdata}\Programs\{#DisplayName}');
end;

procedure WriteStartupChoice;
var Enabled: String;
begin
  if WizardIsTaskSelected('backgroundstartup') then Enabled := 'true' else Enabled := 'false';
  if not SaveStringToFile(ExpandConstant('{app}\config\startup-choice.json'), '{"enabled":' + Enabled + ',"revision":"' + GetDateTimeString('yyyymmddhhnnsszzz', '-', ':') + '"}', False) then
    RaiseException('The background permission choice could not be saved.');
end;

const
  PROCESS_QUERY_LIMITED_INFORMATION = $1000;
  STILL_ACTIVE = 259;

function OpenProcess(Access: LongWord; InheritHandle: Boolean; ProcessId: LongWord): THandle;
  external 'OpenProcess@kernel32.dll stdcall';
function GetExitCodeProcess(Process: THandle; var ExitCode: LongWord): Boolean;
  external 'GetExitCodeProcess@kernel32.dll stdcall';
function CloseHandle(Handle: THandle): Boolean;
  external 'CloseHandle@kernel32.dll stdcall';
function GetLastError: LongWord;
  external 'GetLastError@kernel32.dll stdcall';

function InstanceIsRunning(LockPath: String): Boolean;
var
  LockContent: AnsiString;
  ProcessId: Integer;
  ProcessHandle: THandle;
  ExitCode: LongWord;
begin
  Result := False;
  if not LoadStringFromFile(LockPath, LockContent) then
    Exit;
  ProcessId := StrToIntDef(Trim(String(LockContent)), 0);
  if ProcessId <= 0 then Exit;
  ProcessHandle := OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, ProcessId);
  if ProcessHandle = 0 then begin
    { An unknown/inaccessible process must not permit a potentially unsafe upgrade.
      ERROR_INVALID_PARAMETER is the normal result for a PID that no longer exists. }
    Result := GetLastError <> 87;
    Exit;
  end;
  try
    Result := (not GetExitCodeProcess(ProcessHandle, ExitCode)) or (ExitCode = STILL_ACTIVE);
  finally
    CloseHandle(ProcessHandle);
  end;
end;

function InboxIsRunning: Boolean;
var
  Locator, Services, Processes, Item: Variant;
  Index: Integer;
  RunningPath: String;
begin
  Result := InstanceIsRunning(ExpandConstant('{localappdata}\{#DataDirectoryName}\.local\instance.lock')) or
    InstanceIsRunning(ExpandConstant('{localappdata}\{#DataDirectoryName}\.demo\instance.lock'));
  if Result then Exit;
  { All-user upgrades must also protect a collector started by another Windows
    user. Inspect only executable identity, never another user's private data. }
  try
    Locator := CreateOleObject('WbemScripting.SWbemLocator');
    Services := Locator.ConnectServer('', 'root\CIMV2');
    Processes := Services.ExecQuery('SELECT ExecutablePath FROM Win32_Process WHERE Name = ''node.exe''');
    for Index := 0 to Processes.Count - 1 do begin
      Item := Processes.ItemIndex(Index);
      if not VarIsNull(Item.ExecutablePath) then begin
        RunningPath := Item.ExecutablePath;
        if CompareText(RunningPath, ExpandConstant('{app}\runtime\node.exe')) = 0 then begin
          Result := True;
          Exit;
        end;
      end;
    end;
  except
    { Fail closed if process safety cannot be checked. }
    Result := True;
  end;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var PreviousFolder: String; CurrentRoot, OtherRoot: Integer;
begin
  Result := '';
  if IsAdminInstallMode then begin CurrentRoot := HKLM; OtherRoot := HKCU; end
  else begin CurrentRoot := HKCU; OtherRoot := HKLM; end;
  if RegKeyExists(OtherRoot, '{#UninstallRegistryKey}') then begin
    Result := 'An older installation uses a different installation scope. Stop and uninstall that program first, then install here. Your saved login, settings and client files are retained.';
    Exit;
  end;
  { Confirm a record and read its location explicitly before comparing paths.
    Log the branch so future setup failures identify the record involved. }
  if RegKeyExists(CurrentRoot, '{#UninstallRegistryKey}') then begin
    PreviousFolder := '';
    if not RegQueryStringValue(CurrentRoot, '{#UninstallRegistryKey}', 'InstallLocation', PreviousFolder) then begin
      Result := 'An installation record exists but its program location is missing. Ask your administrator to repair that installation record. No saved data has been changed.';
      Exit;
    end;
    if Trim(PreviousFolder) = '' then begin
      Result := 'An installation record exists but its program location is empty. Ask your administrator to repair that installation record. No saved data has been changed.';
      Exit;
    end;
    Log('Confirmed previous program folder: ' + PreviousFolder);
    if CompareText(RemoveBackslashUnlessRoot(PreviousFolder), RemoveBackslashUnlessRoot(WizardDirValue)) <> 0 then begin
      Result := 'To change the program location, stop and uninstall the older program first. Your saved login, settings and client files are retained. Then install into Program Files.';
      Exit;
    end;
  end else begin
    Log('No existing installation record for this installer identity and scope.');
  end;
  if InboxIsRunning then
    Result := 'Stop Whatsapp downloader for all Windows users before updating. If it is already stopped, ask your administrator to check Windows process-query access. Your client data will be retained.';
end;

function InitializeUninstall: Boolean;
begin
  Result := not InboxIsRunning;
  if not Result then
    MsgBox('Close Whatsapp downloader using Stop inbox before uninstalling. Your client data will be retained.', mbError, MB_OK);
end;
