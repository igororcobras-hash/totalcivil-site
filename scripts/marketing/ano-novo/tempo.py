import subprocess
VD=[float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'v{i}.wav'])) for i in range(1,7)]
VO=[.55]
for d,g in zip(VD,(.45,.5,.55,1.05,.5)): VO.append(VO[-1]+d+g)
B2,B3,B4,B5,B6=VO[1]-.35,VO[2]-.45,VO[3]-.5,VO[4]-1.1,VO[5]-.45
TA=VO[2]+VD[2]*.48; TB=VO[2]+VD[2]*.75; DUR=round(VO[5]+VD[5]+1.5,1)
