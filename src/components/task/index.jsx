import * as React from 'react';
import { useEffect, useContext, useState } from "react"
import { MainContext } from './../../context/main';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import Box from '@mui/material/Box';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useTranslation } from "react-i18next";
import GetAppIcon from '@mui/icons-material/GetApp';
import PublishIcon from '@mui/icons-material/Publish';
import { ApiTaskService } from '../../services/apiTaskService';
import { TaskForm } from './TaskForm';
import { TaskRow } from './TaskRow';
import { DownloadDialog } from './DownloadDialog';
import { ImportDialog, ExportDialog } from './ImportExportDialog';

const defaultValue = {
    "original": {
        "urls": [],
        "result_name": "",
        "md5": "",
        "run_type": "EveryDay",
        "cron": "",
        "enabled": true,
        "keyword_dislike": [],
        "keyword_like": [],
        "http_timeout": 20000,
        "check_timeout": 20000,
        "concurrent": 30,
        "sort": false,
        "no_check": false,
        "rename": false,
        "ffmpeg_check": false,
        "not_http_skip": false,
        "same_save_num": 0,
        "fast_sort": false,
    },
    "id": "",
    "create_time": 0,
    "task_info": {
        "run_type": "EveryDay",
        "last_run_time": 0,
        "next_run_time": 0,
        "is_running": false,
        "task_status": "Pending"
    }
}

export default function TaskList() {
    const _mainContext = useContext(MainContext);
    const { t } = useTranslation();
    const [taskService] = useState(() => new ApiTaskService());

    const [formDialog, setFormDialog] = useState(false);
    const [formValue, setFormValue] = useState(null);
    const [taskList, setTaskList] = useState([]);
    const [openAlertBar, setOpenAlertBar] = useState(false);
    const [alertBarMsg, setAlertBarMsg] = useState("");
    const [openDownloadBody, setOpenDownloadBody] = useState(false);
    const [downloadBody, setDownloadBody] = useState({ "content": "", "url": "" });
    const [showImportDialog, setShowImportDialog] = useState(false);
    const [showExportDialog, setShowExportDialog] = useState(false);
    const [exportBody, setExportBody] = useState('');
    const [nowTaskId, setNowTaskId] = useState('')
    const [historyOpen, setHistoryOpen] = useState(false);
    const [history, setHistory] = useState([]);
    const [selectedHistory, setSelectedHistory] = useState(null);
    const [historyAnalysis, setHistoryAnalysis] = useState(null);
    const [historyAnalyzing, setHistoryAnalyzing] = useState(false);

    useEffect(() => {
        get_task_list();
    }, []);

    const handleClickOpen = (value) => {
        setFormValue(value);
        setFormDialog(true);
    };

    const handleClose = () => {
        setFormDialog(false);
        setFormValue(null);
    };

    const handleSave = async (value) => {
        try {
            if (value.id === '') {
                await taskService.addTask(getTaskSaveData(value));
            } else {
                await taskService.updateTask(value.id, getTaskSaveData(value));
            }
            get_task_list();
        } catch (e) {
            handleOpenAlertBar(e.message);
        }
    };

    const getTaskSaveData = (value) => {
        return {
            "urls": value.original.urls,
            "result_name": value.original.result_name,
            "md5": "",
            "run_type": value.original.run_type,
            "cron": value.original.cron || "",
            "enabled": value.original.enabled ?? true,
            "keyword_dislike": value.original.keyword_dislike,
            "keyword_like": value.original.keyword_like,
            "http_timeout": value.original.http_timeout,
            "check_timeout": value.original.check_timeout,
            "sort": value.original.sort,
            "no_check": value.original.no_check,
            "concurrent": value.original.concurrent,
            "rename": value.original.rename,
            "ffmpeg_check": value.original.ffmpeg_check,
            "not_http_skip": value.original.not_http_skip,
            "same_save_num": value.original.same_save_num,
            "fast_sort": value.original.fast_sort,
        };
    };

    const handleDelete = async (value) => {
        try {
            await taskService.deleteTask(value.id);
            get_task_list();
        } catch (e) {
            handleOpenAlertBar(e.message);
        }
    };

    const get_task_list = async () => {
        try {
            let resp = await taskService.getTaskList();
            setTaskList(resp.list);
            setNowTaskId(resp.now_id);
        } catch (e) {
            setTaskList([]);
            handleOpenAlertBar(t('获取任务失败，请检查服务是否正常启动'));
        }
    };

    const handleOpenAlertBar = (msg) => {
        setAlertBarMsg(msg);
        setOpenAlertBar(true);
    };

    const handleCloseAlertBar = () => {
        setAlertBarMsg("");
        setOpenAlertBar(false);
    };

    const doTaskRightNow = async (id) => {
        try {
            await taskService.runTask(id);
            get_task_list();
        } catch (e) {
            handleOpenAlertBar(t('操作失败'));
        }
    };

    const stopTask = async (id) => {
        try {
            await taskService.stopTask(id);
            handleOpenAlertBar(t('已发送停止请求'));
            setTimeout(get_task_list, 300);
        } catch (e) {
            handleOpenAlertBar(t('操作失败'));
        }
    };

    const toggleEnabled = async (id, enabled) => {
        try {
            await taskService.setTaskEnabled(id, enabled);
            get_task_list();
        } catch (e) {
            handleOpenAlertBar(t('操作失败'));
        }
    };

    const openHistory = async (id) => {
        try {
            const data = await taskService.getTaskHistory(id);
            setHistory(data.list || []);
            setSelectedHistory(null);
            setHistoryAnalysis(null);
            setHistoryOpen(true);
        } catch (e) {
            handleOpenAlertBar(t('获取执行历史失败'));
        }
    };

    const analyzeHistory = async (item) => {
        if (!item.diagnostic_file) return;
        setHistoryAnalyzing(true);
        try {
            const data = await taskService.analyzeDiagnostic(item.diagnostic_file);
            setHistoryAnalysis(data);
        } catch (e) {
            handleOpenAlertBar(e.response?.data?.msg || t('AI 解读失败'));
        } finally {
            setHistoryAnalyzing(false);
        }
    };

    const getDownloadBody = async (id) => {
        // setOpenDownloadBody(true);
        try {
            const data = await taskService.getTaskDetail(id);
            setOpenDownloadBody(true);
            setDownloadBody({ "task_id": id, "check_result": data.check_result, "original": data });
        } catch (e) {
            handleOpenAlertBar(t('操作失败'));
        }
    };

    const handleDownloadClose = (val) => {
        setOpenDownloadBody(val);
    };

    const fmtReportTime = (secs) => (secs ? new Date(secs * 1000).toLocaleString() : '-');

    const refreshList = () => {
        setTaskList([]);
        get_task_list();
    };

    // const handleImportDialog = (val) => {
    //     setShowImportDialog(val);
    // };

    // const handleExportDialog = async (val) => {
    //     if (val) {
    //         try {
    //             const data = await taskService.exportTasks();
    //             setShowExportDialog(true);
    //             setExportBody(JSON.stringify(data));
    //         } catch (e) {
    //             handleOpenAlertBar(t('获取失败'));
    //         }
    //     } else {
    //         setShowExportDialog(false);
    //     }
    // };

    // const handleSaveImportData = async (val) => {
    //     try {
    //         const data = JSON.parse(val);
    //         await taskService.importTasks(data);
    //         setShowImportDialog(false);
    //         refreshList();
    //     } catch (e) {
    //         handleOpenAlertBar(t('保存失败'));
    //     }
    // };

    return (
        <Box style={{ padding: '0 20px' }}>
            <Box style={{
                marginBottom: '10px',
                display: 'flex',
                justifyContent: 'space-between'
            }}>
                <Box>
                    <Button
                        variant="contained"
                        size='small'
                        startIcon={<AddIcon />}
                        onClick={() => handleClickOpen(null)}
                        style={{ marginRight: '10px' }}
                    >
                        {t('新增')}
                    </Button>
                    <Button
                        variant="outlined"
                        size='small'
                        startIcon={<RefreshIcon />}
                        onClick={refreshList}
                        style={{ marginRight: '10px' }}
                    >
                        {t('刷新列表')}
                    </Button>
                </Box>
                {/* <Box>
                    <Button
                        variant="outlined"
                        size='small'
                        startIcon={<PublishIcon />}
                        style={{ marginRight: '10px' }}
                        onClick={() => handleImportDialog(true)}
                    >
                        {t('任务导入')}
                    </Button>
                    <Button
                        variant="outlined"
                        size='small'
                        startIcon={<GetAppIcon />}
                        onClick={() => handleExportDialog(true)}
                    >
                        {t('任务导出')}
                    </Button>
                </Box> */}
            </Box>
            <Snackbar
                open={openAlertBar}
                autoHideDuration={6000}
                onClose={handleCloseAlertBar}
                message={alertBarMsg}
            />
            <TaskForm
                taskService={taskService}
                formValue={formValue}
                open={formDialog}
                onClose={handleClose}
                handleSave={handleSave}
                handleDelete={handleDelete}
                checkType="server"
            />
            <DownloadDialog
                formValue={downloadBody}
                open={openDownloadBody}
                onClose={handleDownloadClose}
            />
            <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} maxWidth="lg" fullWidth>
                <DialogTitle>{t('执行历史与检测报告')}</DialogTitle>
                <DialogContent dividers>
                    {selectedHistory && (
                        <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
                            <Typography variant="subtitle1" fontWeight={600}>
                                {fmtReportTime(selectedHistory.started_at)} · {selectedHistory.status}
                            </Typography>
                            {selectedHistory.report ? (
                                <Box sx={{ my: 1 }}>
                                    <Typography>总数 {selectedHistory.report.total} · 成功 {selectedHistory.report.success} · 失败 {selectedHistory.report.failed}</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        m3u8 {selectedHistory.report.m3u8_total} · rtmp {selectedHistory.report.rtmp} · rtsp {selectedHistory.report.rtsp} · 其他 {selectedHistory.report.other}
                                    </Typography>
                                </Box>
                            ) : <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>本次没有生成检测报告</Typography>}
                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                {selectedHistory.diagnostic_file && <Button size="small" component="a" href={`/api/diagnostics/download/${selectedHistory.diagnostic_file}`}>下载诊断日志</Button>}
                                {selectedHistory.diagnostic_file && <Button size="small" disabled={historyAnalyzing} onClick={() => analyzeHistory(selectedHistory)}>{historyAnalyzing ? 'AI 解读中' : 'AI 解读'}</Button>}
                            </Box>
                            {historyAnalysis && (
                                <Alert severity="info" sx={{ mt: 1 }}>
                                    <Typography variant="body2">{historyAnalysis.summary}</Typography>
                                    {(historyAnalysis.suggestions || []).map((item, index) => (
                                        <Typography key={index} variant="caption" sx={{ display: 'block' }}>
                                            {item.setting}：{item.current} → {item.recommended}（{item.reason}）
                                        </Typography>
                                    ))}
                                </Alert>
                            )}
                        </Paper>
                    )}
                    {history.length === 0 ? <Typography>{t('暂无数据')}</Typography> : (
                        <Table size="small">
                            <TableHead><TableRow>
                                <TableCell>{t('开始时间')}</TableCell><TableCell>{t('状态')}</TableCell>
                                <TableCell align="right">{t('耗时')}（ms）</TableCell><TableCell>{t('错误')}</TableCell><TableCell>{t('操作')}</TableCell>
                            </TableRow></TableHead>
                            <TableBody>{history.map((item, index) => (
                                <TableRow key={`${item.started_at}-${index}`} selected={selectedHistory === item} hover>
                                    <TableCell>{fmtReportTime(item.started_at)}</TableCell>
                                    <TableCell>{item.status}</TableCell>
                                    <TableCell align="right">{item.duration_ms}</TableCell>
                                    <TableCell>{item.error || '-'}</TableCell>
                                    <TableCell><Button size="small" onClick={() => { setSelectedHistory(item); setHistoryAnalysis(null); }}>{t('查看')}</Button></TableCell>
                                </TableRow>
                            ))}</TableBody>
                        </Table>
                    )}
                </DialogContent>
                <DialogActions><Button onClick={() => setHistoryOpen(false)}>{t('关闭')}</Button></DialogActions>
            </Dialog>
            {/* <ImportDialog
                open={showImportDialog}
                onClose={handleImportDialog}
                onSave={handleSaveImportData}
            /> */}
            {/* <ExportDialog
                open={showExportDialog}
                formValue={exportBody}
                onClose={handleExportDialog}
            /> */}
            <Paper sx={{ overflow: 'hidden' }}>
                <TableContainer>
                    <Table aria-label="simple table">
                        <TableHead>
                            <TableRow>
                                <TableCell>{t('任务id')}</TableCell>
                                <TableCell align="right">{t('运行时间')}</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {taskList.map((row) => (
                                <TaskRow
                                    key={row.id}
                                    row={row}
                                    doTaskRightNow={doTaskRightNow}
                                    showDownloadDialog={getDownloadBody}
                                    clickTask={() => handleClickOpen(row)}
                                    source="task"
                                    isNowHandle={row.id===nowTaskId}
                                    onStopTask={stopTask}
                                    onToggleEnabled={toggleEnabled}
                                    onOpenHistory={openHistory}
                                />
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>
        </Box>
    );
}