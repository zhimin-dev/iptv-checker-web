import * as React from 'react';
import { useState, useContext, useEffect } from 'react';
import { MainContext } from './../../context/main';
import { useTranslation } from "react-i18next";
import {
    TableRow,
    TableCell,
    IconButton,
    Button,
    Tooltip,
    Collapse,
    Box,
    Table,
} from '@mui/material';
import RemoveRedEyeIcon from '@mui/icons-material/RemoveRedEye';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import { scheduleLabel } from './schedule';
import { color, justifyContent } from '@mui/system';

export const TaskRow = ({ isNowHandle, row, clickTask, doTaskRightNow, source, showDownloadDialog, checkTaskRefetch, checkTaskContinue, checkTaskAgain, onStopTask, onToggleEnabled, onOpenHistory }) => {
    const _mainContext = useContext(MainContext);
    const { t } = useTranslation();

    // 当前时间戳（秒）：每 10 秒刷新一次，用于判断「立即执行」按钮是否展示
    const [nowTs, setNowTs] = useState(() => Math.floor(Date.now() / 1000));
    useEffect(() => {
        const timer = setInterval(() => setNowTs(Math.floor(Date.now() / 1000)), 10000);
        return () => clearInterval(timer);
    }, []);

    /** 定时任务：下一次运行时间距当前超过 3 分钟才展示「立即执行」；
     *  未排程任务（next_run_time 为 0）始终展示 */
    const showRunNow = () => {
        const next = row.task_info && row.task_info.next_run_time;
        if (!next || next <= 0) return true;
        return next - nowTs > 180;
    };

    const handleTaskRightNow = (id) => {
        doTaskRightNow(id);
    };

    const openDownloadDialog = (id) => {
        showDownloadDialog(id);
    };

    const handleTaskRefetch = (id) => {
        console.log("handleTaskRefetch", id);
        checkTaskRefetch(id)
    };

    const handleTaskContinue = (id) => {
        console.log("handleTaskContinue", id);
        checkTaskContinue(id)
    };

    const handleTaskAgain = (id) => {
        console.log("handleTaskContinue", id);
        checkTaskAgain(id)
    }

    const downloadFile = (id, extention) => {
        let saveData = [];
        let saveSameNum = row.original.same_save_num;
        for (let i = 0; i < row.list.length; i++) {
            if (row.list[i].status === 200) {
                saveData.push(row.list[i])
            }
        }
        // saveSameNum >0，相同名称保留saveSameNum个，其他删除
        if (saveSameNum > 0) {
            const nameGroups = {};
            saveData.forEach(item => {
                if (!nameGroups[item.name]) {
                    nameGroups[item.name] = [];
                }
                nameGroups[item.name].push(item);
            });

            // Keep only saveSameNum items per name group
            saveData = Object.values(nameGroups).flatMap(group =>
                group.slice(0, saveSameNum)
            );
        }
        if (source === 'ltask' && _mainContext.nowMod === 1) {
            _mainContext.clientSaveFile(saveData, extention === 'txt' ? 'txt' : 'm3u')
        } else {
            _mainContext.webSaveFile(saveData, extention === 'txt' ? 'txt' : 'm3u')
        }
    }

    return (
        <React.Fragment>
            <TableRow>
                <TableCell width={400}>
                    <Button onClick={() => clickTask()} variant="text">{row.id}</Button>
                    <Box>
                        {
                            source === 'task' ? (
                                <Box>
                                    <Button color="success" onClick={() => openDownloadDialog(row.id)} size="small" startIcon={<RemoveRedEyeIcon />}>
                                        {t('查看')}
                                    </Button>
                                    {
                                        !isNowHandle && showRunNow() ? (
                                            <Button color="success" onClick={() => handleTaskRightNow(row.id)}>{t('立即执行')}</Button>
                                        ) : ''
                                    }
                                    {row.task_info.is_running && onStopTask ? (
                                        <Button color="error" size="small" onClick={() => onStopTask(row.id)}>{t('停止')}</Button>
                                    ) : null}
                                    {!row.task_info.is_running && onToggleEnabled ? (
                                        <Button size="small" onClick={() => onToggleEnabled(row.id, !(row.original.enabled ?? true))}>
                                            {(row.original.enabled ?? true) ? t('暂停调度') : t('恢复调度')}
                                        </Button>
                                    ) : null}
                                    {onOpenHistory ? (
                                        <Button size="small" onClick={() => onOpenHistory(row.id)}>{t('历史')}</Button>
                                    ) : null}

                                </Box>
                            ) : (
                                <Box style={{ display: "flex" }}>
                                    <Button size="small" color="success" startIcon={<FileDownloadIcon />} onClick={() => downloadFile(row.id, 'm3u')}>
                                        .m3u
                                    </Button>
                                    <Button size="small" color="success" startIcon={<FileDownloadIcon />} onClick={() => downloadFile(row.id, 'txt')}>
                                        .txt
                                    </Button>
                                </Box>
                            )
                        }
                    </Box>
                </TableCell>
                <TableCell align='right' width={300}>
                    <div>{t('任务创建时间')}：{row.create_time > 0 ? (new Date(row.create_time * 1000).toLocaleTimeString('zh-CN', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false })) : ''}</div>
                    {
                        row.task_info.last_run_time > 0 ? (
                            <div>{t('最后运行时间')}：{(new Date(row.task_info.last_run_time * 1000).toLocaleTimeString('zh-CN', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false }))}</div>
                        ) : ''
                    }
                    <div>
                        {t('当前状态')}：{row.task_info.is_running ? t('正在执行中') : ((row.original.enabled ?? true) ? t('待运行') : t('已暂停'))}
                    </div>
                    {
                        source === 'task' && row.task_info.next_run_time > 0 ? (
                            <div>{t('下一次运行时间')}：{new Date(row.task_info.next_run_time * 1000).toLocaleTimeString('zh-CN', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false })}</div>
                        ) : ''
                    }
                    {
                        source === 'task' ? (
                            <div>{t('运行时间')}：{scheduleLabel(row.original)}</div>
                        ) : ''
                    }
                    <div>
                        {
                            row.task_info.task_status === "FetchDataError" ? (
                                <Button onClick={() => handleTaskRefetch(row.id)} style={{ color: 'red', cursor: 'pointer' }}>{t('重新获取')}</Button>
                            ) : ''
                        }
                        {
                            row.task_info.task_status === "FetchSomeDataError" ? (
                                <Button onClick={() => handleTaskContinue(row.id)} style={{ color: 'orange', cursor: 'pointer' }}>{t('继续执行')}</Button>
                            ) : ''
                        }
                        {
                            row.task_info.task_status === "Completed" ? (
                                <Button onClick={() => handleTaskAgain(row.id)} style={{ color: 'green', cursor: 'pointer' }}>{t('再次检查')}</Button>
                            ) : ''
                        }
                    </div>
                </TableCell>
            </TableRow>
        </React.Fragment>
    );
}; 