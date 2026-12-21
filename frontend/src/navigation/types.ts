import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
    Today: undefined;
    Plan: undefined;
    Focus: 
        |   {
                taskId?: string;
                taskTitle?: string;
                plannedMinutes?: number;
            }
        | undefined;
    Reflection: undefined;
};

export type RootStackParamList = {
    Login: undefined;
    Register: undefined;
    MainTabs: NavigatorScreenParams<MainTabParamList> | undefined ;
    AddTask: { taskId?: string } | undefined;
    Settings: undefined;
};