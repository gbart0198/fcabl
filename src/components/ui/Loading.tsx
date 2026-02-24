import { Component } from "solid-js";

export const LoadingState: Component<{ message: string }> = (props) => (
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4rem 0;">
        <div
            style="width: 3rem; height: 3rem; border-radius: 50%; border: 3px solid rgba(212,185,63,0.2); border-top-color: #d4b93f; animation: spin 0.8s linear infinite; margin-bottom: 1rem;"
        />
        <p style="color: rgba(255,255,255,0.4); font-size: 0.9rem;">{props.message}</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
);

