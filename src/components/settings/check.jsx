import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Snackbar, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ApiTaskService } from '../../services/apiTaskService';

export default function CheckSettings() {
    const { t } = useTranslation();
    const taskService = new ApiTaskService();
    const [failTimes, setFailTimes] = useState(5);
    const [autoCleanDays, setAutoCleanDays] = useState(7);
    const [openSnackbar, setOpenSnackbar] = useState(false);
    const [snackbarMsg, setSnackbarMsg] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        taskService.getBlacklist(0, 1).then((data) => {
            if (typeof data.fail_times === 'number') setFailTimes(data.fail_times);
            if (typeof data.auto_clean_days === 'number') setAutoCleanDays(data.auto_clean_days);
        }).catch(() => {});
    }, []);

    const save = async () => {
        setError('');
        try {
            await taskService.setBlacklistConfig({
                fail_times: Math.max(1, Number(failTimes) || 5),
                auto_clean_days: Math.max(1, Number(autoCleanDays) || 7),
            });
            setSnackbarMsg(t('保存成功'));
            setOpenSnackbar(true);
        } catch (e) {
            setError(e.message || t('保存失败'));
        }
    };

    return (
        <Box sx={{ p: 3, maxWidth: 900 }}>
            <Snackbar open={openSnackbar} autoHideDuration={3000} onClose={() => setOpenSnackbar(false)} message={snackbarMsg} />
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Card>
                <CardContent>
                    <Typography variant="h5">自动屏蔽规则</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ my: 2 }}>
                        屏蔽状态现在是源健康记录的一部分。连续失败达到阈值后暂停检测；成功检测会解除自动屏蔽，手动屏蔽需在源健康中心手动恢复。
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                        <TextField size="small" type="number" label="连续失败次数" value={failTimes}
                            onChange={(e) => setFailTimes(e.target.value)} inputProps={{ min: 1, max: 100 }} />
                        <TextField size="small" type="number" label="自动解除天数" value={autoCleanDays}
                            onChange={(e) => setAutoCleanDays(e.target.value)} inputProps={{ min: 1, max: 365 }} />
                        <Button variant="contained" onClick={save}>保存规则</Button>
                        <Button variant="outlined" onClick={() => { window.location.hash = '/health'; }}>
                            前往源健康中心
                        </Button>
                    </Box>
                </CardContent>
            </Card>
        </Box>
    );
}
