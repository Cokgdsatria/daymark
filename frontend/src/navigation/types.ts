export type MainTabParamList = {
    Today: undefined;
    Plan: undefined;
    Focus: undefined;
    Reflection: undefined;
};

export type RootStackParamList = {
    Login: undefined;
    Register: undefined;
    MainTabs: undefined;
    AddTask: { taskId?: string } | undefined;
    Settings: undefined;
};